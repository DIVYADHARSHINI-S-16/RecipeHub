import crypto from "crypto";

export const FOOD_STYLES = [
  "Home-Style",
  "Traditional",
  "Quick & Easy",
  "Healthy / Light",
  "Gourmet / Restaurant",
  "Street Food",
  "Fusion",
  "Festive / Comfort",
];

export const normalizeDishTitle = (title = "") =>
  String(title)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export const generateShareCode = () => `RH-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

export const scoreRecipeQuality = (recipe) => {
  let score = 0;
  const desc = String(recipe.description || "").trim();
  const ingredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : [];
  const steps = Array.isArray(recipe.steps) ? recipe.steps : [];
  const tags = Array.isArray(recipe.tags) ? recipe.tags : [];
  const cookingTime = Number(recipe.cookingTime) || 0;
  const foodStyle = recipe.foodStyle || "Home-Style";

  if (desc.length >= 40) score += 10;
  if (desc.length >= 100) score += 8;

  score += Math.min(ingredients.length, 8) * 4;
  const withQty = ingredients.filter((i) => /^\d/.test(String(i).trim())).length;
  if (ingredients.length > 0 && withQty / ingredients.length >= 0.5) score += 8;

  score += Math.min(steps.length, 6) * 5;
  const hasTiming = steps.some((s) => /\b(\d+\s*(min|minute|minutes|sec|hour|hr|°f|°c))\b/i.test(s));
  if (hasTiming) score += 6;

  if (recipe.image?.url) score += 15;
  if (tags.length > 0) score += 5;

  // Food style alignment bonus
  if (foodStyle === "Quick & Easy" && cookingTime > 0 && cookingTime <= 25) score += 6;
  else if (foodStyle === "Gourmet / Restaurant" && steps.length >= 4) score += 6;
  else if (foodStyle === "Traditional" && ingredients.length >= 5) score += 6;
  else if (foodStyle === "Healthy / Light" && (recipe.category === "Vegan" || tags.some((t) => /healthy|gluten|vegan|protein/i.test(t)))) score += 6;
  else if (foodStyle) score += 3;

  return score;
};

export const canUserAccessRecipe = (recipe, user, accessCode = "") => {
  const visibility = recipe?.visibility || "public";
  if (visibility === "public") return true;
  if (!user) return false;

  const authorId = (recipe.author?._id || recipe.author || "").toString();
  if (authorId && authorId === user._id.toString()) return true;

  if (visibility === "private") return false;

  if (visibility === "shared") {
    const userEmail = String(user.email || "").trim().toLowerCase();
    const sharedList = (recipe.sharedWith || []).map((e) => String(e).trim().toLowerCase());
    if (userEmail && sharedList.includes(userEmail)) return true;
    if (accessCode && recipe.shareCode && accessCode.trim().toUpperCase() === recipe.shareCode.toUpperCase()) {
      return true;
    }
  }

  return false;
};

export const buildVisibilityFilterForUser = (user) => {
  if (!user) return { visibility: "public" };
  const email = String(user.email || "").trim().toLowerCase();
  return {
    $or: [
      { visibility: "public" },
      { visibility: { $exists: false } },
      { author: user._id },
      { visibility: "shared", sharedWith: email },
    ],
  };
};
