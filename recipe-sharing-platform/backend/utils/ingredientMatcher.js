const normalizeStem = (word) => {
  const w = String(word || "").trim().toLowerCase();
  if (w.length <= 3) return w;
  if (w.endsWith("ies")) return `${w.slice(0, -3)}y`;
  if (w.endsWith("oes") || w.endsWith("ches") || w.endsWith("shes") || w.endsWith("xes")) {
    return w.slice(0, -2);
  }
  if (w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
};

export const parsePantryTerms = (input) => {
  const arr = Array.isArray(input) ? input : String(input || "").split(",");
  const unique = new Set();
  arr.forEach((raw) => {
    const cleaned = String(raw || "").trim().toLowerCase();
    if (cleaned.length >= 2) unique.add(cleaned);
  });
  return Array.from(unique);
};

const ingredientMatchesTerm = (ingredientLine, term) => {
  const line = String(ingredientLine || "").toLowerCase();
  if (line.includes(term)) return true;

  const stemmedTerm = normalizeStem(term);
  if (stemmedTerm.length >= 2 && line.includes(stemmedTerm)) return true;

  return false;
};

export const scoreRecipesByIngredients = (recipes, pantryTerms, limit = 12) => {
  if (!pantryTerms.length) return [];

  const scored = [];
  for (const recipe of recipes) {
    const ingredients = recipe.ingredients || [];
    if (!ingredients.length) continue;

    const matchedIngredients = [];
    const missingIngredients = [];

    for (const ing of ingredients) {
      const matched = pantryTerms.some((term) => ingredientMatchesTerm(ing, term));
      if (matched) {
        matchedIngredients.push(ing);
      } else {
        missingIngredients.push(ing);
      }
    }

    if (matchedIngredients.length === 0) continue;

    const matchPercent = Math.round((matchedIngredients.length / ingredients.length) * 100);
    scored.push({
      ...recipe,
      matchedIngredients,
      missingIngredients,
      matchCount: matchedIngredients.length,
      totalIngredients: ingredients.length,
      matchPercent,
    });
  }

  scored.sort(
    (a, b) =>
      b.matchPercent - a.matchPercent ||
      b.matchCount - a.matchCount ||
      a.missingIngredients.length - b.missingIngredients.length
  );

  return scored.slice(0, limit);
};
