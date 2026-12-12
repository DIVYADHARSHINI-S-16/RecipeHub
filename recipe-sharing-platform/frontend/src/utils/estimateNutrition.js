/**
 * Estimates per-serving calories (kcal), protein (g), carbs (g), and fat (g)
 * from a recipe's ingredient list using approximate USDA per-100g values.
 */

const QUANTITY_REGEX = /^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(\.\d+)?)\s*/;

// Nutrition per 100g: [kcal, protein_g, carbs_g, fat_g]
const INGREDIENT_DB = [
  // Proteins: poultry, meat, seafood, eggs, tofu
  { keys: ["chicken breast", "chicken"], val: [165, 31, 0, 3.6], unitG: 150 },
  { keys: ["chicken thigh"], val: [209, 26, 0, 10.9], unitG: 130 },
  { keys: ["turkey"], val: [155, 29, 0, 3.5], unitG: 140 },
  { keys: ["duck"], val: [337, 19, 0, 28], unitG: 180 },
  { keys: ["ground beef", "beef", "veal"], val: [250, 26, 0, 15], unitG: 170 },
  { keys: ["bacon", "pancetta", "guanciale", "prosciutto"], val: [417, 37, 1, 29], unitG: 20 },
  { keys: ["sausage"], val: [301, 14, 2, 26], unitG: 65 },
  { keys: ["salmon"], val: [208, 20, 0, 13], unitG: 160 },
  { keys: ["prawn", "shrimp"], val: [99, 24, 0.2, 0.3], unitG: 15 },
  { keys: ["egg yolk"], val: [322, 16, 3.6, 27], unitG: 17 },
  { keys: ["egg white"], val: [52, 11, 0.7, 0.2], unitG: 33 },
  { keys: ["egg"], val: [143, 13, 1.1, 9.5], unitG: 50 },
  { keys: ["tofu"], val: [144, 15.8, 2.8, 8.7], unitG: 200 },

  // Dairy & plant milks
  { keys: ["butter", "ghee"], val: [717, 0.9, 0.1, 81], unitG: 14 },
  { keys: ["heavy cream", "whipping cream", "cream"], val: [340, 2.1, 2.8, 36], unitG: 15 },
  { keys: ["sour cream"], val: [198, 2.4, 4.6, 19], unitG: 15 },
  { keys: ["cream cheese", "mascarpone"], val: [342, 6, 4.1, 34], unitG: 28 },
  { keys: ["condensed milk"], val: [321, 7.9, 54, 8.7], unitG: 20 },
  { keys: ["evaporated milk"], val: [134, 6.8, 10, 7.6], unitG: 15 },
  { keys: ["coconut milk"], val: [197, 2.0, 2.8, 21], unitG: 240 },
  { keys: ["oat milk", "almond milk"], val: [45, 1.0, 6.5, 1.5], unitG: 240 },
  { keys: ["milk"], val: [61, 3.2, 4.8, 3.3], unitG: 240 },
  { keys: ["greek yogurt", "yogurt"], val: [73, 8.5, 4.0, 2.2], unitG: 240 },
  { keys: ["parmesan", "parmigiano", "pecorino"], val: [431, 38, 4.1, 29], unitG: 10 },
  { keys: ["mozzarella", "ricotta", "feta", "paneer", "halloumi", "cheddar", "gruyère", "provolone", "queso", "monterey", "cheese"], val: [280, 18, 2.5, 22], unitG: 28 },

  // Oils & fats
  { keys: ["olive oil", "sesame oil", "coconut oil", "vegetable oil", "neutral oil", "cooking oil", "oil", "duck fat"], val: [884, 0, 0, 100], unitG: 14 },

  // Grains, pasta, bread, flours
  { keys: ["fettuccine", "linguine", "spaghetti", "pasta", "macaroni", "penne", "soba", "ramen", "lasagna", "noodle", "vermicelli"], val: [355, 12.5, 72, 1.5], unitG: 85 },
  { keys: ["jasmine rice", "basmati rice", "arborio", "bomba", "white rice", "brown rice", "rice"], val: [360, 7.1, 79, 0.7], unitG: 185 },
  { keys: ["quinoa", "farro"], val: [368, 14, 64, 6], unitG: 170 },
  { keys: ["rolled oats", "oats"], val: [389, 17, 66, 6.9], unitG: 90 },
  { keys: ["tapioca", "cornstarch"], val: [358, 0.2, 88, 0.1], unitG: 120 },
  { keys: ["bread flour", "all-purpose flour", "buckwheat flour", "flour", "panko", "breadcrumb", "graham cracker"], val: [364, 10.3, 76, 1.0], unitG: 120 },
  { keys: ["puff pastry", "kataifi", "phyllo"], val: [420, 6.5, 45, 24], unitG: 225 },
  { keys: ["sourdough", "brioche", "ciabatta", "baguette", "bread", "english muffin", "tortilla", "pita", "flatbread", "ladyfinger", "wonton"], val: [265, 9, 49, 3.2], unitG: 40 },

  // Legumes, nuts, seeds
  { keys: ["chickpea", "lentil", "black bean", "dal"], val: [164, 8.9, 27, 2.6], unitG: 180 },
  { keys: ["tahini", "peanut"], val: [595, 17, 21, 54], unitG: 15 },
  { keys: ["almond", "walnut", "cashew", "chestnut", "pistachio", "sesame seed", "chia seed"], val: [575, 18, 20, 50], unitG: 120 },

  // Sugars & sweeteners
  { keys: ["maple syrup", "honey", "agave", "simple syrup"], val: [304, 0.3, 82, 0], unitG: 20 },
  { keys: ["brown sugar", "powdered sugar", "granulated sugar", "sugar", "jaggery"], val: [387, 0, 100, 0], unitG: 12 },

  // Chocolate & cocoa
  { keys: ["chocolate hazelnut spread"], val: [539, 6.3, 57.5, 30.9], unitG: 20 },
  { keys: ["cocoa powder"], val: [228, 19.6, 57.9, 13.7], unitG: 8 },
  { keys: ["dark chocolate", "bittersweet", "chocolate chunk", "chocolate"], val: [546, 5.5, 61, 31], unitG: 28 },

  // Fruits & Vegetables
  { keys: ["avocado"], val: [160, 2, 8.5, 14.7], unitG: 150 },
  { keys: ["potato", "yuca", "cassava"], val: [87, 2, 20, 0.1], unitG: 170 },
  { keys: ["banana"], val: [89, 1.1, 23, 0.3], unitG: 118 },
  { keys: ["mango"], val: [60, 0.8, 15, 0.4], unitG: 165 },
  { keys: ["blueberry", "blueberries", "berry", "berries", "strawberry", "strawberries", "raspberry", "raspberries", "blackberry", "blackberries"], val: [52, 0.9, 12, 0.3], unitG: 145 },
  { keys: ["apple"], val: [52, 0.3, 14, 0.2], unitG: 180 },
  { keys: ["watermelon"], val: [30, 0.6, 7.6, 0.2], unitG: 150 },
  { keys: ["tomato", "tomatoes", "marinara"], val: [22, 1.1, 4.8, 0.2], unitG: 120 },
  { keys: ["onion", "shallot"], val: [40, 1.1, 9.3, 0.1], unitG: 110 },
  { keys: ["garlic"], val: [149, 6.4, 33, 0.5], unitG: 4 },
  { keys: ["spinach", "kale", "cabbage", "broccoli", "green bean", "zucchini", "eggplant", "aubergine", "fennel", "pepper", "cucumber", "carrot", "mushroom", "edamame", "pea", "corn", "bok choy"], val: [30, 2.2, 5.5, 0.3], unitG: 100 },
  { keys: ["lime", "lemon"], val: [29, 0.7, 9.3, 0.3], unitG: 60 },

  // Condiments & misc
  { keys: ["pesto"], val: [420, 5, 6, 42], unitG: 15 },
  { keys: ["mayo", "mayonnaise", "aioli"], val: [680, 1, 0.6, 75], unitG: 14 },
  { keys: ["soy sauce", "vinegar", "miso", "mustard", "broth", "stock"], val: [45, 3, 5, 0.5], unitG: 15 },
  { keys: ["ice cream"], val: [207, 3.5, 24, 11], unitG: 65 },
  { keys: ["sago"], val: [358, 0.2, 89, 0.1], unitG: 150 },
];

const parseQuantity = (token) => {
  if (!token) return 1;
  if (token.includes(" ")) {
    const [whole, frac] = token.split(" ");
    const [n, d] = frac.split("/").map(Number);
    return Number(whole) + (d ? n / d : 0);
  }
  if (token.includes("/")) {
    const [n, d] = token.split("/").map(Number);
    return d ? n / d : 1;
  }
  const num = parseFloat(token);
  return Number.isFinite(num) ? num : 1;
};

const estimateGrams = (line, qty, entry) => {
  const lower = line.toLowerCase();
  if (/\bkg\b/.test(lower)) return qty * 1000;
  if (/\bg\b|\bgrams?\b/.test(lower)) return qty;
  if (/\blb\b|\blbs\b|\bpounds?\b/.test(lower)) return qty * 453.6;
  if (/\boz\b|\bounce/.test(lower)) return qty * 28.35;
  if (/\bml\b/.test(lower)) return qty;
  if (/\bcups?\b/.test(lower)) return qty * Math.min(240, Math.max(90, entry.unitG));
  if (/\btbsp\b|\btablespoons?\b/.test(lower)) return qty * 14.5;
  if (/\btsp\b|\bteaspoons?\b/.test(lower)) return qty * 4.8;
  if (/\bcans?\b/.test(lower)) return qty * 400;
  if (/\bsheets?\b/.test(lower)) return qty * 225;
  if (/\bslices?\b|\bstrips?\b/.test(lower)) return qty * 30;
  if (/\bcloves?\b/.test(lower)) return qty * 4;
  return qty * entry.unitG;
};

export const estimateRecipeNutrition = (ingredients = [], servings = 4) => {
  const validServings = Math.max(1, Number(servings) || 1);
  let totalKcal = 0;
  let totalProtein = 0;
  let totalCarbs = 0;
  let totalFat = 0;
  let matchedCount = 0;

  for (const rawLine of ingredients) {
    const line = String(rawLine || "").trim();
    if (!line) continue;

    const lower = line.toLowerCase();
    // Skip zero-cal basics
    if (/^(water|ice\b|salt\b|black pepper|kosher salt|flaky sea salt)/.test(lower)) {
      continue;
    }

    const match = line.match(QUANTITY_REGEX);
    const qty = match ? parseQuantity(match[1]) : 1;
    const entry = INGREDIENT_DB.find((item) => item.keys.some((k) => lower.includes(k)));

    if (entry) {
      matchedCount += 1;
      const grams = estimateGrams(line, qty, entry);
      const factor = grams / 100;
      totalKcal += entry.val[0] * factor;
      totalProtein += entry.val[1] * factor;
      totalCarbs += entry.val[2] * factor;
      totalFat += entry.val[3] * factor;
    }
  }

  return {
    calories: Math.round(totalKcal / validServings),
    protein: Math.round(totalProtein / validServings),
    carbs: Math.round(totalCarbs / validServings),
    fat: Math.round(totalFat / validServings),
    matchedCount,
    totalCount: ingredients.length,
  };
};
