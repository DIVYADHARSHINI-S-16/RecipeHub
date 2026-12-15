import mongoose from "mongoose";
import Recipe from "../models/Recipe.model.js";
import Review from "../models/Review.model.js";
import User from "../models/User.model.js";
import { deleteFromCloudinary } from "../utils/cloudinaryUpload.js";
import { parsePantryTerms, scoreRecipesByIngredients } from "../utils/ingredientMatcher.js";
import { validateRecipeContent } from "../utils/contentModeration.js";
import {
  normalizeDishTitle,
  scoreRecipeQuality,
  generateShareCode,
  canUserAccessRecipe,
  buildVisibilityFilterForUser,
} from "../utils/recipeQuality.js";

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalizeStringList = (val) => {
  if (!val) return [];
  const arr = Array.isArray(val) ? val : String(val).split(",");
  return arr.map((item) => String(item).trim()).filter(Boolean);
};

const normalizeEmailList = (val) => {
  if (!val) return [];
  const arr = Array.isArray(val) ? val : String(val).split(",");
  return Array.from(
    new Set(
      arr
        .map((item) => String(item).trim().toLowerCase())
        .filter((email) => /^\S+@\S+\.\S+$/.test(email))
    )
  );
};

const attachRatingsToRecipes = async (recipes) => {
  if (!recipes.length) return [];
  const recipeIds = recipes.map((r) => r._id);

  const stats = await Review.aggregate([
    { $match: { recipe: { $in: recipeIds } } },
    {
      $group: {
        _id: "$recipe",
        averageRating: { $avg: "$rating" },
        reviewCount: { $sum: 1 },
      },
    },
  ]);

  const statsMap = new Map(
    stats.map((s) => [
      s._id.toString(),
      {
        averageRating: Math.round(s.averageRating * 10) / 10,
        reviewCount: s.reviewCount,
      },
    ])
  );

  return recipes.map((recipe) => {
    const obj = typeof recipe.toObject === "function" ? recipe.toObject() : recipe;
    const ratingInfo = statsMap.get(obj._id.toString()) || { averageRating: 0, reviewCount: 0 };
    return { ...obj, ...ratingInfo };
  });
};

export const createRecipe = async (req, res, next) => {
  try {
    const {
      title,
      description,
      ingredients,
      steps,
      cookingTime,
      servings,
      category,
      difficulty,
      foodStyle = "Home-Style",
      visibility = "public",
      sharedWith,
      tags,
      image,
    } = req.body;

    if (!title || !description || !ingredients || !steps || !cookingTime || !servings || !category) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const ingList = normalizeStringList(ingredients);
    const stepList = normalizeStringList(steps);
    const tagList = normalizeStringList(tags);

    const moderation = validateRecipeContent({
      title,
      description,
      ingredients: ingList,
      steps: stepList,
      tags: tagList,
    });
    if (!moderation.valid) {
      return res.status(400).json({ message: moderation.message });
    }

    const candidatePayload = {
      title: title.trim(),
      description: description.trim(),
      ingredients: ingList,
      steps: stepList,
      cookingTime: Number(cookingTime),
      servings: Number(servings),
      category,
      difficulty: difficulty || "Medium",
      foodStyle,
      visibility,
      sharedWith: visibility === "shared" ? normalizeEmailList(sharedWith) : [],
      shareCode: visibility === "shared" ? generateShareCode() : "",
      tags: tagList,
      image: image || { url: "", publicId: "" },
      author: req.user._id,
    };

    let replacedDuplicate = false;
    let replacedAuthor = "";

    // If public, check if another recipe with the same dish name exists and keep the better option by food style & completeness
    if (visibility === "public") {
      const normalizedTarget = normalizeDishTitle(candidatePayload.title);
      const existingCandidates = await Recipe.find({
        $or: [{ visibility: "public" }, { visibility: { $exists: false } }],
        isSuperseded: { $ne: true },
      })
        .populate("author", "name")
        .lean();

      const sameDish = existingCandidates.find(
        (r) => normalizeDishTitle(r.title) === normalizedTarget
      );

      if (sameDish) {
        const existingScore = scoreRecipeQuality(sameDish);
        const candidateScore = scoreRecipeQuality(candidatePayload);

        if (existingScore >= candidateScore) {
          return res.status(409).json({
            message: `A better-rated ${sameDish.foodStyle || "Home-Style"} version of "${sameDish.title}" by ${sameDish.author?.name || "another chef"} already exists.`,
            duplicateFound: true,
            betterOption: "existing",
            existingRecipeId: sameDish._id,
            existingTitle: sameDish.title,
            existingFoodStyle: sameDish.foodStyle || "Home-Style",
            existingAuthor: sameDish.author?.name || "Unknown",
          });
        }

        await Recipe.findByIdAndUpdate(sameDish._id, { isSuperseded: true });
        replacedDuplicate = true;
        replacedAuthor = sameDish.author?.name || "";
      }
    }

    const recipe = await Recipe.create(candidatePayload);
    const populatedRecipe = await recipe.populate("author", "name avatar");
    const [enriched] = await attachRatingsToRecipes([populatedRecipe]);

    res.status(201).json({
      ...enriched,
      ...(replacedDuplicate ? { replacedDuplicate: true, replacedAuthor } : {}),
    });
  } catch (error) {
    next(error);
  }
};

export const getRecipes = async (req, res, next) => {
  try {
    const { search, category, difficulty, foodStyle, chef, maxTime, sort = "newest" } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 9));

    const andConditions = [
      buildVisibilityFilterForUser(req.user),
      { isSuperseded: { $ne: true } },
    ];

    if (search && search.trim()) {
      const safePattern = new RegExp(escapeRegex(search.trim()), "i");
      andConditions.push({
        $or: [
          { title: safePattern },
          { description: safePattern },
          { ingredients: safePattern },
          { tags: safePattern },
          { foodStyle: safePattern },
        ],
      });
    }

    if (category && category !== "All") {
      andConditions.push({ category });
    }

    if (difficulty && difficulty !== "All") {
      andConditions.push({ difficulty });
    }

    if (foodStyle && foodStyle !== "All") {
      andConditions.push({ foodStyle });
    }

    if (chef && chef !== "All" && mongoose.Types.ObjectId.isValid(chef)) {
      andConditions.push({ author: new mongoose.Types.ObjectId(chef) });
    }

    if (maxTime && Number(maxTime) > 0) {
      andConditions.push({ cookingTime: { $lte: Number(maxTime) } });
    }

    const query = { $and: andConditions };
    const skip = (page - 1) * limit;

    if (sort === "rating" || sort === "reviews") {
      const sortField =
        sort === "rating" ? { averageRating: -1, reviewCount: -1 } : { reviewCount: -1, averageRating: -1 };
      const [aggResult, total] = await Promise.all([
        Recipe.aggregate([
          { $match: query },
          {
            $lookup: {
              from: "reviews",
              localField: "_id",
              foreignField: "recipe",
              as: "reviewsData",
            },
          },
          {
            $addFields: {
              reviewCount: { $size: "$reviewsData" },
              averageRating: {
                $cond: [
                  { $gt: [{ $size: "$reviewsData" }, 0] },
                  { $round: [{ $avg: "$reviewsData.rating" }, 1] },
                  0,
                ],
              },
            },
          },
          { $project: { reviewsData: 0, ingredients: 0, steps: 0 } },
          { $sort: { ...sortField, createdAt: -1 } },
          { $skip: skip },
          { $limit: limit },
        ]),
        Recipe.countDocuments(query),
      ]);

      const populated = await Recipe.populate(aggResult, { path: "author", select: "name avatar" });

      res.setHeader("Cache-Control", "private, max-age=30");
      return res.status(200).json({
        recipes: populated,
        totalRecipes: total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        currentPage: page,
      });
    }

    const sortMap = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      quickest: { cookingTime: 1, createdAt: -1 },
    };
    const sortOption = sortMap[sort] || sortMap.newest;

    const [recipes, total] = await Promise.all([
      Recipe.find(query)
        .select("-ingredients -steps")
        .populate("author", "name avatar")
        .sort(sortOption)
        .skip(skip)
        .limit(limit)
        .lean(),
      Recipe.countDocuments(query),
    ]);

    const enrichedRecipes = await attachRatingsToRecipes(recipes);

    res.setHeader("Cache-Control", "private, max-age=30");
    res.status(200).json({
      recipes: enrichedRecipes,
      totalRecipes: total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      currentPage: page,
    });
  } catch (error) {
    next(error);
  }
};

export const getAvailableChefs = async (req, res, next) => {
  try {
    const query = {
      $and: [buildVisibilityFilterForUser(req.user), { isSuperseded: { $ne: true } }],
    };

    const grouped = await Recipe.aggregate([
      { $match: query },
      { $group: { _id: "$author", recipeCount: { $sum: 1 } } },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "authorDoc",
        },
      },
      { $unwind: "$authorDoc" },
      {
        $project: {
          _id: "$authorDoc._id",
          name: "$authorDoc.name",
          recipeCount: 1,
        },
      },
      { $sort: { name: 1 } },
    ]);

    res.status(200).json(grouped);
  } catch (error) {
    next(error);
  }
};

export const getRecipeById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Recipe not found" });
    }

    const recipe = await Recipe.findById(req.params.id).populate("author", "name avatar bio").lean();

    if (!recipe) {
      return res.status(404).json({ message: "Recipe not found" });
    }

    if (!canUserAccessRecipe(recipe, req.user, req.query.access)) {
      return res.status(403).json({
        message: "This recipe is private. Only the author or invited relatives/friends can view it.",
      });
    }

    const [enriched] = await attachRatingsToRecipes([recipe]);
    res.setHeader("Cache-Control", "private, max-age=30");
    res.status(200).json(enriched);
  } catch (error) {
    next(error);
  }
};

export const updateRecipe = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Recipe not found" });
    }

    const recipe = await Recipe.findById(req.params.id);

    if (!recipe) {
      return res.status(404).json({ message: "Recipe not found" });
    }

    if (recipe.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to update this recipe" });
    }

    const {
      title,
      description,
      ingredients,
      steps,
      cookingTime,
      servings,
      category,
      difficulty,
      foodStyle,
      visibility,
      sharedWith,
      tags,
      image,
    } = req.body;

    const nextTitle = title ?? recipe.title;
    const nextDescription = description ?? recipe.description;
    const nextIngredients = ingredients ? normalizeStringList(ingredients) : recipe.ingredients;
    const nextSteps = steps ? normalizeStringList(steps) : recipe.steps;
    const nextTags = tags !== undefined ? normalizeStringList(tags) : recipe.tags;

    const moderation = validateRecipeContent({
      title: nextTitle,
      description: nextDescription,
      ingredients: nextIngredients,
      steps: nextSteps,
      tags: nextTags,
    });
    if (!moderation.valid) {
      return res.status(400).json({ message: moderation.message });
    }

    recipe.title = nextTitle;
    recipe.description = nextDescription;
    recipe.ingredients = nextIngredients;
    recipe.steps = nextSteps;
    recipe.cookingTime = cookingTime !== undefined ? Number(cookingTime) : recipe.cookingTime;
    recipe.servings = servings !== undefined ? Number(servings) : recipe.servings;
    recipe.category = category ?? recipe.category;
    recipe.difficulty = difficulty ?? recipe.difficulty;
    recipe.foodStyle = foodStyle ?? recipe.foodStyle;
    recipe.tags = nextTags;
    recipe.image = image ?? recipe.image;

    if (visibility !== undefined) {
      recipe.visibility = visibility;
      if (visibility === "shared") {
        if (!recipe.shareCode) recipe.shareCode = generateShareCode();
        if (sharedWith !== undefined) recipe.sharedWith = normalizeEmailList(sharedWith);
      } else if (visibility === "private") {
        recipe.sharedWith = [];
      }
    } else if (sharedWith !== undefined && recipe.visibility === "shared") {
      recipe.sharedWith = normalizeEmailList(sharedWith);
    }

    const updatedRecipe = await recipe.save();
    const populatedRecipe = await updatedRecipe.populate("author", "name avatar");
    const [enriched] = await attachRatingsToRecipes([populatedRecipe]);

    res.status(200).json(enriched);
  } catch (error) {
    next(error);
  }
};

export const deleteRecipe = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Recipe not found" });
    }

    const recipe = await Recipe.findById(req.params.id);

    if (!recipe) {
      return res.status(404).json({ message: "Recipe not found" });
    }

    if (recipe.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to delete this recipe" });
    }

    await Promise.all([
      recipe.deleteOne(),
      Review.deleteMany({ recipe: recipe._id }),
      User.updateMany({ favorites: recipe._id }, { $pull: { favorites: recipe._id } }),
      recipe.image?.publicId ? deleteFromCloudinary(recipe.image.publicId) : Promise.resolve(),
    ]);

    res.status(200).json({ message: "Recipe deleted successfully", id: req.params.id });
  } catch (error) {
    next(error);
  }
};

export const getMyRecipes = async (req, res, next) => {
  try {
    const recipes = await Recipe.find({ author: req.user._id })
      .select("-ingredients -steps")
      .populate("author", "name avatar")
      .sort({ createdAt: -1 })
      .lean();

    const enrichedRecipes = await attachRatingsToRecipes(recipes);
    res.status(200).json(enrichedRecipes);
  } catch (error) {
    next(error);
  }
};

export const matchRecipesByIngredients = async (req, res, next) => {
  try {
    const terms = parsePantryTerms(req.body?.ingredients);
    if (!terms.length) {
      return res.status(400).json({ message: "Please enter at least one ingredient" });
    }

    const limit = Math.min(24, Math.max(1, parseInt(req.body?.limit, 10) || 12));
    const allRecipes = await Recipe.find({
      $and: [buildVisibilityFilterForUser(req.user), { isSuperseded: { $ne: true } }],
    })
      .populate("author", "name avatar")
      .lean();

    const matched = scoreRecipesByIngredients(allRecipes, terms, limit);
    const enriched = await attachRatingsToRecipes(matched);

    res.status(200).json({
      queryIngredients: terms,
      totalMatches: enriched.length,
      recipes: enriched,
    });
  } catch (error) {
    next(error);
  }
};
