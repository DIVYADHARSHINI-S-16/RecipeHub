import mongoose from "mongoose";
import Recipe from "../models/Recipe.model.js";
import Review from "../models/Review.model.js";
import User from "../models/User.model.js";
import { deleteFromCloudinary } from "../utils/cloudinaryUpload.js";
import { parsePantryTerms, scoreRecipesByIngredients } from "../utils/ingredientMatcher.js";

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalizeStringList = (val) => {
  if (!val) return [];
  const arr = Array.isArray(val) ? val : String(val).split(",");
  return arr.map((item) => String(item).trim()).filter(Boolean);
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
      tags,
      image,
    } = req.body;

    if (!title || !description || !ingredients || !steps || !cookingTime || !servings || !category) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const recipe = await Recipe.create({
      title,
      description,
      ingredients: normalizeStringList(ingredients),
      steps: normalizeStringList(steps),
      cookingTime: Number(cookingTime),
      servings: Number(servings),
      category,
      difficulty: difficulty || "Medium",
      tags: normalizeStringList(tags),
      image: image || { url: "", publicId: "" },
      author: req.user._id,
    });

    const populatedRecipe = await recipe.populate("author", "name avatar");
    const [enriched] = await attachRatingsToRecipes([populatedRecipe]);

    res.status(201).json(enriched);
  } catch (error) {
    next(error);
  }
};

export const getRecipes = async (req, res, next) => {
  try {
    const { search, category, difficulty, maxTime, sort = "newest" } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 9));

    const query = {};

    if (search && search.trim()) {
      const safePattern = new RegExp(escapeRegex(search.trim()), "i");
      query.$or = [
        { title: safePattern },
        { description: safePattern },
        { ingredients: safePattern },
        { tags: safePattern },
      ];
    }

    if (category && category !== "All") {
      query.category = category;
    }

    if (difficulty && difficulty !== "All") {
      query.difficulty = difficulty;
    }

    if (maxTime && Number(maxTime) > 0) {
      query.cookingTime = { $lte: Number(maxTime) };
    }

    const skip = (page - 1) * limit;

    if (sort === "rating" || sort === "reviews") {
      const sortField = sort === "rating" ? { averageRating: -1, reviewCount: -1 } : { reviewCount: -1, averageRating: -1 };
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

export const getRecipeById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Recipe not found" });
    }

    const recipe = await Recipe.findById(req.params.id).populate("author", "name avatar bio").lean();

    if (!recipe) {
      return res.status(404).json({ message: "Recipe not found" });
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
      tags,
      image,
    } = req.body;

    recipe.title = title ?? recipe.title;
    recipe.description = description ?? recipe.description;
    recipe.ingredients = ingredients ? normalizeStringList(ingredients) : recipe.ingredients;
    recipe.steps = steps ? normalizeStringList(steps) : recipe.steps;
    recipe.cookingTime = cookingTime !== undefined ? Number(cookingTime) : recipe.cookingTime;
    recipe.servings = servings !== undefined ? Number(servings) : recipe.servings;
    recipe.category = category ?? recipe.category;
    recipe.difficulty = difficulty ?? recipe.difficulty;
    recipe.tags = tags !== undefined ? normalizeStringList(tags) : recipe.tags;
    recipe.image = image ?? recipe.image;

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
    const allRecipes = await Recipe.find({})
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
