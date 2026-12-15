import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { isDbConnected } from "../config/db.js";
import generateToken, { getJwtSecret } from "../utils/generateToken.js";
import { validateRegisterInput, validateLoginInput } from "../utils/validators.js";
import { DEMO_USERS, SEED_RECIPES, SEED_REVIEWS } from "../data/seedData.js";
import { parsePantryTerms, scoreRecipesByIngredients } from "../utils/ingredientMatcher.js";
import { validateRecipeContent, moderateText } from "../utils/contentModeration.js";
import {
  normalizeDishTitle,
  scoreRecipeQuality,
  generateShareCode,
  canUserAccessRecipe,
} from "../utils/recipeQuality.js";

const makeId = () => crypto.randomBytes(12).toString("hex");

const createInitialStore = () => {
  const now = Date.now();
  const demoPasswordHash = bcrypt.hashSync(process.env.DEMO_USER_PASSWORD || "RecipeHub123!", 10);

  const users = DEMO_USERS.map((u, idx) => ({
    _id: makeId(),
    name: u.name,
    email: u.email,
    password: demoPasswordHash,
    avatar: u.avatar || "",
    bio: u.bio || "",
    favorites: [],
    createdAt: new Date(now - (idx + 10) * 86400000).toISOString(),
  }));

  const recipes = SEED_RECIPES.map((r, idx) => {
    const { authorIndex, ...rest } = r;
    const timestamp = new Date(now - idx * 3600000).toISOString();
    return {
      _id: makeId(),
      ...rest,
      author: users[authorIndex % users.length]._id,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
  });

  const reviews = SEED_REVIEWS.map((rev, idx) => ({
    _id: makeId(),
    recipe: recipes[rev.recipeIndex]._id,
    user: users[rev.userIndex % users.length]._id,
    rating: rev.rating,
    comment: rev.comment,
    createdAt: new Date(now - idx * 1800000).toISOString(),
  }));

  return { users, recipes, reviews };
};

const getStore = () => {
  if (!globalThis.__recipeHubDemoStore) {
    globalThis.__recipeHubDemoStore = createInitialStore();
  }
  return globalThis.__recipeHubDemoStore;
};

const getDemoUserFromReq = (req, store) => {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer ")) return null;
  try {
    const token = auth.split(" ")[1];
    const decoded = jwt.verify(token, getJwtSecret());
    return store.users.find((u) => u._id === decoded.id) || null;
  } catch {
    return null;
  }
};

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  avatar: user.avatar || "",
  bio: user.bio || "",
  favorites: user.favorites || [],
  createdAt: user.createdAt,
});

const enrichRecipe = (recipe, store, includeBio = false) => {
  const authorObj = store.users.find((u) => u._id === recipe.author);
  const recipeReviews = store.reviews.filter((r) => r.recipe === recipe._id);
  const reviewCount = recipeReviews.length;
  const averageRating = reviewCount
    ? Math.round((recipeReviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount) * 10) / 10
    : 0;

  return {
    ...recipe,
    author: authorObj
      ? {
          _id: authorObj._id,
          name: authorObj.name,
          avatar: authorObj.avatar || "",
          ...(includeBio ? { bio: authorObj.bio || "" } : {}),
        }
      : { _id: "unknown", name: "Unknown Chef", avatar: "" },
    averageRating,
    reviewCount,
  };
};

const normalizeList = (val) => {
  if (!val) return [];
  const arr = Array.isArray(val) ? val : String(val).split(",");
  return arr.map((s) => String(s).trim()).filter(Boolean);
};

export const demoFallbackMiddleware = async (req, res, next) => {
  if (isDbConnected()) return next();

  // Always let health check pass to main route handler
  if (req.path === "/health" || req.originalUrl.startsWith("/api/health")) {
    return next();
  }

  if (process.env.ALLOW_DEMO_FALLBACK === "false") {
    return res.status(503).json({
      message: "Database connection is unavailable. Please configure a valid MONGO_URI.",
    });
  }

  res.setHeader("X-Data-Source", "demo-fallback");
  const store = getStore();
  const path = req.originalUrl.split("?")[0];
  const method = req.method.toUpperCase();

  try {
    // AUTH ROUTES
    if (path === "/api/auth/register" && method === "POST") {
      const name = req.body.name;
      const email = req.body.email?.trim().toLowerCase();
      const password = req.body.password;
      const { isValid, errors } = validateRegisterInput({ name, email, password });
      if (!isValid) return res.status(400).json({ message: "Validation failed", errors });

      if (store.users.some((u) => u.email === email)) {
        return res.status(400).json({ message: "User already exists with this email" });
      }

      const newUser = {
        _id: makeId(),
        name: name.trim(),
        email,
        password: await bcrypt.hash(password, 10),
        avatar: "",
        bio: "",
        favorites: [],
        createdAt: new Date().toISOString(),
      };
      store.users.push(newUser);

      return res.status(201).json({
        ...sanitizeUser(newUser),
        token: generateToken(newUser._id),
      });
    }

    if (path === "/api/auth/login" && method === "POST") {
      const email = req.body.email?.trim().toLowerCase();
      const password = req.body.password;
      const { isValid, errors } = validateLoginInput({ email, password });
      if (!isValid) return res.status(400).json({ message: "Validation failed", errors });

      const user = store.users.find((u) => u.email === email);
      if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      return res.status(200).json({
        ...sanitizeUser(user),
        token: generateToken(user._id),
      });
    }

    if (path === "/api/auth/me" && method === "GET") {
      const user = getDemoUserFromReq(req, store);
      if (!user) return res.status(401).json({ message: "Not authorized" });
      return res.status(200).json(sanitizeUser(user));
    }

    // RECIPES ROUTES
    if (path === "/api/recipes/chefs" && method === "GET") {
      const user = getDemoUserFromReq(req, store);
      if (!user) return res.status(401).json({ message: "Not authorized" });

      const visible = store.recipes.filter(
        (r) => !r.isSuperseded && canUserAccessRecipe(r, user)
      );
      const counts = new Map();
      visible.forEach((r) => {
        counts.set(r.author, (counts.get(r.author) || 0) + 1);
      });
      const chefs = Array.from(counts.entries())
        .map(([authorId, recipeCount]) => {
          const u = store.users.find((usr) => usr._id === authorId);
          return u ? { _id: u._id, name: u.name, recipeCount } : null;
        })
        .filter(Boolean)
        .sort((a, b) => a.name.localeCompare(b.name));
      return res.status(200).json(chefs);
    }

    if (path === "/api/recipes/user/my-recipes" && method === "GET") {
      const user = getDemoUserFromReq(req, store);
      if (!user) return res.status(401).json({ message: "Not authorized" });

      const mine = store.recipes
        .filter((r) => r.author === user._id)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .map((r) => enrichRecipe(r, store));
      return res.status(200).json(mine);
    }

    if (path === "/api/recipes/match-ingredients" && method === "POST") {
      const user = getDemoUserFromReq(req, store);
      if (!user) return res.status(401).json({ message: "Not authorized, please login to view recipes" });

      const terms = parsePantryTerms(req.body?.ingredients);
      if (!terms.length) {
        return res.status(400).json({ message: "Please enter at least one ingredient" });
      }
      const limit = Math.min(24, Math.max(1, parseInt(req.body?.limit, 10) || 12));
      const allEnriched = store.recipes
        .filter((r) => !r.isSuperseded && canUserAccessRecipe(r, user))
        .map((r) => enrichRecipe(r, store));
      const matched = scoreRecipesByIngredients(allEnriched, terms, limit);

      return res.status(200).json({
        queryIngredients: terms,
        totalMatches: matched.length,
        recipes: matched,
      });
    }

    if (path === "/api/recipes" && method === "GET") {
      const user = getDemoUserFromReq(req, store);
      if (!user) return res.status(401).json({ message: "Not authorized, please login to view recipes" });

      const {
        search = "",
        category = "All",
        difficulty = "All",
        foodStyle = "All",
        chef = "All",
        maxTime,
        sort = "newest",
      } = req.query;
      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 9));

      let list = store.recipes
        .filter((r) => !r.isSuperseded && canUserAccessRecipe(r, user))
        .map((r) => enrichRecipe(r, store));

      if (search.trim()) {
        const q = search.trim().toLowerCase();
        list = list.filter(
          (r) =>
            r.title.toLowerCase().includes(q) ||
            r.description.toLowerCase().includes(q) ||
            r.ingredients.some((i) => i.toLowerCase().includes(q)) ||
            (r.tags || []).some((t) => t.toLowerCase().includes(q)) ||
            (r.foodStyle || "Home-Style").toLowerCase().includes(q)
        );
      }

      if (category && category !== "All") {
        list = list.filter((r) => r.category === category);
      }

      if (difficulty && difficulty !== "All") {
        list = list.filter((r) => (r.difficulty || "Medium") === difficulty);
      }

      if (foodStyle && foodStyle !== "All") {
        list = list.filter((r) => (r.foodStyle || "Home-Style") === foodStyle);
      }

      if (chef && chef !== "All") {
        list = list.filter((r) => r.author?._id === chef);
      }

      if (maxTime && Number(maxTime) > 0) {
        list = list.filter((r) => r.cookingTime <= Number(maxTime));
      }

      if (sort === "oldest") {
        list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      } else if (sort === "quickest") {
        list.sort((a, b) => a.cookingTime - b.cookingTime);
      } else if (sort === "rating") {
        list.sort((a, b) => b.averageRating - a.averageRating || b.reviewCount - a.reviewCount);
      } else if (sort === "reviews") {
        list.sort((a, b) => b.reviewCount - a.reviewCount || b.averageRating - a.averageRating);
      } else {
        list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      }

      const total = list.length;
      const start = (page - 1) * limit;
      const paginated = list.slice(start, start + limit).map(({ ingredients, steps, ...summary }) => summary);

      res.setHeader("Cache-Control", "private, max-age=30");
      return res.status(200).json({
        recipes: paginated,
        totalRecipes: total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        currentPage: page,
      });
    }

    if (path === "/api/recipes" && method === "POST") {
      const user = getDemoUserFromReq(req, store);
      if (!user) return res.status(401).json({ message: "Not authorized" });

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

      const ingList = normalizeList(ingredients);
      const stepList = normalizeList(steps);
      const tagList = normalizeList(tags);

      const mod = validateRecipeContent({
        title,
        description,
        ingredients: ingList,
        steps: stepList,
        tags: tagList,
      });
      if (!mod.valid) {
        return res.status(400).json({ message: mod.message });
      }

      const sharedEmails =
        visibility === "shared"
          ? normalizeList(sharedWith)
              .map((e) => e.toLowerCase())
              .filter((e) => /^\S+@\S+\.\S+$/.test(e))
          : [];

      const now = new Date().toISOString();
      const recipe = {
        _id: makeId(),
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
        sharedWith: sharedEmails,
        shareCode: visibility === "shared" ? generateShareCode() : "",
        isSuperseded: false,
        tags: tagList,
        image: image || { url: "", publicId: "" },
        author: user._id,
        createdAt: now,
        updatedAt: now,
      };

      let replacedDuplicate = false;
      let replacedAuthor = "";

      if (visibility === "public") {
        const target = normalizeDishTitle(recipe.title);
        const existing = store.recipes.find(
          (r) => (r.visibility || "public") === "public" && !r.isSuperseded && normalizeDishTitle(r.title) === target
        );
        if (existing) {
          const existingScore = scoreRecipeQuality(existing);
          const newScore = scoreRecipeQuality(recipe);
          const existingAuthorObj = store.users.find((u) => u._id === existing.author);
          if (existingScore >= newScore) {
            return res.status(409).json({
              message: `A better-rated ${existing.foodStyle || "Home-Style"} version of "${existing.title}" by ${existingAuthorObj?.name || "another chef"} already exists.`,
              duplicateFound: true,
              betterOption: "existing",
              existingRecipeId: existing._id,
              existingTitle: existing.title,
              existingFoodStyle: existing.foodStyle || "Home-Style",
              existingAuthor: existingAuthorObj?.name || "Unknown",
            });
          }
          existing.isSuperseded = true;
          replacedDuplicate = true;
          replacedAuthor = existingAuthorObj?.name || "";
        }
      }

      store.recipes.unshift(recipe);
      return res.status(201).json({
        ...enrichRecipe(recipe, store),
        ...(replacedDuplicate ? { replacedDuplicate: true, replacedAuthor } : {}),
      });
    }

    const recipeMatch = path.match(/^\/api\/recipes\/([^/]+)$/);
    if (recipeMatch) {
      const id = recipeMatch[1];
      const recipe = store.recipes.find((r) => r._id === id);

      if (method === "GET") {
        const user = getDemoUserFromReq(req, store);
        if (!user) return res.status(401).json({ message: "Not authorized, please login to view recipes" });
        if (!recipe) return res.status(404).json({ message: "Recipe not found" });
        if (!canUserAccessRecipe(recipe, user, req.query.access)) {
          return res.status(403).json({
            message: "This recipe is private. Only the author or invited relatives/friends can view it.",
          });
        }
        res.setHeader("Cache-Control", "private, max-age=30");
        return res.status(200).json(enrichRecipe(recipe, store, true));
      }

      const user = getDemoUserFromReq(req, store);
      if (!user) return res.status(401).json({ message: "Not authorized" });
      if (!recipe) return res.status(404).json({ message: "Recipe not found" });
      if (recipe.author !== user._id) {
        return res.status(403).json({ message: "Not authorized" });
      }

      if (method === "PUT") {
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

        const nextTitle = title !== undefined ? title.trim() : recipe.title;
        const nextDescription = description !== undefined ? description.trim() : recipe.description;
        const nextIngredients = ingredients !== undefined ? normalizeList(ingredients) : recipe.ingredients;
        const nextSteps = steps !== undefined ? normalizeList(steps) : recipe.steps;
        const nextTags = tags !== undefined ? normalizeList(tags) : recipe.tags;

        const mod = validateRecipeContent({
          title: nextTitle,
          description: nextDescription,
          ingredients: nextIngredients,
          steps: nextSteps,
          tags: nextTags,
        });
        if (!mod.valid) {
          return res.status(400).json({ message: mod.message });
        }

        recipe.title = nextTitle;
        recipe.description = nextDescription;
        recipe.ingredients = nextIngredients;
        recipe.steps = nextSteps;
        if (cookingTime !== undefined) recipe.cookingTime = Number(cookingTime);
        if (servings !== undefined) recipe.servings = Number(servings);
        if (category !== undefined) recipe.category = category;
        if (difficulty !== undefined) recipe.difficulty = difficulty;
        if (foodStyle !== undefined) recipe.foodStyle = foodStyle;
        recipe.tags = nextTags;
        if (image !== undefined) recipe.image = image;

        if (visibility !== undefined) {
          recipe.visibility = visibility;
          if (visibility === "shared") {
            if (!recipe.shareCode) recipe.shareCode = generateShareCode();
            if (sharedWith !== undefined) {
              recipe.sharedWith = normalizeList(sharedWith)
                .map((e) => e.toLowerCase())
                .filter((e) => /^\S+@\S+\.\S+$/.test(e));
            }
          } else if (visibility === "private") {
            recipe.sharedWith = [];
          }
        } else if (sharedWith !== undefined && recipe.visibility === "shared") {
          recipe.sharedWith = normalizeList(sharedWith)
            .map((e) => e.toLowerCase())
            .filter((e) => /^\S+@\S+\.\S+$/.test(e));
        }

        recipe.updatedAt = new Date().toISOString();
        return res.status(200).json(enrichRecipe(recipe, store));
      }

      if (method === "DELETE") {
        store.recipes = store.recipes.filter((r) => r._id !== id);
        store.reviews = store.reviews.filter((rev) => rev.recipe !== id);
        store.users.forEach((u) => {
          u.favorites = u.favorites.filter((fid) => fid !== id);
        });
        return res.status(200).json({ message: "Recipe deleted successfully", id });
      }
    }

    // REVIEWS ROUTES
    const reviewMatch = path.match(/^\/api\/reviews\/([^/]+)$/);
    if (reviewMatch) {
      const paramId = reviewMatch[1];

      if (method === "GET") {
        const user = getDemoUserFromReq(req, store);
        if (!user) return res.status(401).json({ message: "Not authorized, please login to view reviews" });
        const targetRecipe = store.recipes.find((r) => r._id === paramId);
        if (targetRecipe && !canUserAccessRecipe(targetRecipe, user, req.query.access)) {
          return res.status(403).json({ message: "Not authorized to view reviews for this private recipe" });
        }

        const list = store.reviews
          .filter((rev) => rev.recipe === paramId)
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .map((rev) => {
            const u = store.users.find((usr) => usr._id === rev.user);
            return {
              ...rev,
              user: u ? { _id: u._id, name: u.name, avatar: u.avatar || "" } : null,
            };
          });
        const totalReviews = list.length;
        const averageRating = totalReviews
          ? Math.round((list.reduce((s, r) => s + r.rating, 0) / totalReviews) * 10) / 10
          : 0;
        return res.status(200).json({ reviews: list, averageRating, totalReviews });
      }

      const user = getDemoUserFromReq(req, store);
      if (!user) return res.status(401).json({ message: "Not authorized" });

      if (method === "POST") {
        const mod = moderateText(req.body.comment, "Review comment");
        if (!mod.valid) return res.status(400).json({ message: mod.message });

        const rating = Number(req.body.rating);
        if (!rating || rating < 1 || rating > 5) {
          return res.status(400).json({ message: "Rating must be between 1 and 5" });
        }
        const recipe = store.recipes.find((r) => r._id === paramId);
        if (!recipe) return res.status(404).json({ message: "Recipe not found" });
        if (!canUserAccessRecipe(recipe, user, req.query.access || req.body?.access)) {
          return res.status(403).json({ message: "Not authorized to review this private recipe" });
        }

        let existing = store.reviews.find((rev) => rev.recipe === paramId && rev.user === user._id);
        if (existing) {
          existing.rating = rating;
          existing.comment = req.body.comment ? String(req.body.comment).trim() : "";
        } else {
          existing = {
            _id: makeId(),
            recipe: paramId,
            user: user._id,
            rating,
            comment: req.body.comment ? String(req.body.comment).trim() : "",
            createdAt: new Date().toISOString(),
          };
          store.reviews.unshift(existing);
        }
        return res.status(200).json({
          ...existing,
          user: { _id: user._id, name: user.name, avatar: user.avatar || "" },
        });
      }

      if (method === "DELETE") {
        const rev = store.reviews.find((r) => r._id === paramId);
        if (!rev) return res.status(404).json({ message: "Review not found" });
        if (rev.user !== user._id) return res.status(403).json({ message: "Not authorized" });
        store.reviews = store.reviews.filter((r) => r._id !== paramId);
        return res.status(200).json({ message: "Review deleted successfully" });
      }
    }

    // USER PROFILE & FAVORITES ROUTES
    if (path.startsWith("/api/users")) {
      const user = getDemoUserFromReq(req, store);
      if (!user) return res.status(401).json({ message: "Not authorized" });

      if (path === "/api/users/profile" && method === "GET") {
        const recipeCount = store.recipes.filter((r) => r.author === user._id).length;
        return res.status(200).json({
          ...sanitizeUser(user),
          recipeCount,
          favoriteCount: user.favorites.length,
        });
      }

      if (path === "/api/users/profile" && method === "PUT") {
        const { name, bio, avatar } = req.body;
        if (name !== undefined) {
          const modName = moderateText(name, "Name");
          if (!modName.valid) return res.status(400).json({ message: modName.message });
          if (name.trim().length < 2) return res.status(400).json({ message: "Name must be at least 2 characters" });
          user.name = name.trim();
        }
        if (bio !== undefined) {
          const modBio = moderateText(bio, "Bio");
          if (!modBio.valid) return res.status(400).json({ message: modBio.message });
          if (bio.length > 200) return res.status(400).json({ message: "Bio cannot exceed 200 characters" });
          user.bio = bio;
        }
        if (avatar !== undefined) user.avatar = avatar;
        return res.status(200).json(sanitizeUser(user));
      }

      if (path === "/api/users/change-password" && method === "PUT") {
        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword) {
          return res.status(400).json({ message: "Current and new password are required" });
        }
        if (newPassword.length < 6) {
          return res.status(400).json({ message: "New password must be at least 6 characters" });
        }
        if (!(await bcrypt.compare(currentPassword, user.password))) {
          return res.status(401).json({ message: "Current password is incorrect" });
        }
        user.password = await bcrypt.hash(newPassword, 10);
        return res.status(200).json({ message: "Password updated successfully" });
      }

      if (path === "/api/users/favorites" && method === "GET") {
        const favRecipes = user.favorites
          .map((fid) => store.recipes.find((r) => r._id === fid))
          .filter(Boolean)
          .map((r) => enrichRecipe(r, store));
        return res.status(200).json(favRecipes);
      }

      const favMatch = path.match(/^\/api\/users\/favorites\/([^/]+)$/);
      if (favMatch && method === "POST") {
        const recipeId = favMatch[1];
        const recipe = store.recipes.find((r) => r._id === recipeId);
        if (!recipe) return res.status(404).json({ message: "Recipe not found" });

        const isFavorited = user.favorites.includes(recipeId);
        if (isFavorited) {
          user.favorites = user.favorites.filter((fid) => fid !== recipeId);
        } else {
          user.favorites.push(recipeId);
        }
        return res.status(200).json({ favorites: user.favorites, isFavorited: !isFavorited });
      }
    }

    return next();
  } catch (err) {
    return next(err);
  }
};
