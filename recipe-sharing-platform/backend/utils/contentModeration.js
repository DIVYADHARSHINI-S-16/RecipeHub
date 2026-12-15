const BLOCKED_WORDS_REGEX = new RegExp(
  "\\b(" +
    [
      "fuck",
      "fucking",
      "shit",
      "bitch",
      "asshole",
      "bastard",
      "dick",
      "cock",
      "pussy",
      "whore",
      "slut",
      "cunt",
      "fag",
      "faggot",
      "nigger",
      "nigga",
      "retard",
      "porn",
      "xxx",
      "nude",
      "nudes",
      "sex",
      "nsfw",
      "kill yourself",
      "kys",
      "suicide",
      "terrorist",
      "crypto",
      "bitcoin",
      "casino",
      "gambling",
      "viagra",
      "onlyfans",
      "scam",
      "click here",
      "free money",
    ].join("|") +
    ")\\b",
  "i"
);

const CULINARY_KEYWORDS = [
  // Cooking verbs & kitchen actions
  "cook", "bake", "boil", "simmer", "fry", "roast", "grill", "saute", "sauté",
  "steam", "whisk", "mix", "blend", "chop", "slice", "dice", "mince", "marinate",
  "season", "serve", "preheat", "stir", "pour", "fold", "toast", "knead", "chill",
  "freeze", "heat", "melt", "garnish", "peel", "grate", "broil", "poach", "braise",
  "air-fry", "air fry", "sear", "toss", "drizzle", "sprinkle", "whip", "mash",
  // Measurements & kitchenware
  "cup", "cups", "tbsp", "tsp", "tablespoon", "teaspoon", "oz", "ounce", "lb", "lbs",
  "gram", "grams", "kg", "ml", "liter", "clove", "cloves", "pinch", "slice", "slices",
  "can", "cans", "pan", "skillet", "pot", "oven", "bowl", "blender", "waffle",
  // Core food & beverage nouns
  "flour", "sugar", "salt", "pepper", "oil", "butter", "ghee", "milk", "cream",
  "egg", "eggs", "chicken", "beef", "lamb", "pork", "turkey", "duck", "fish",
  "salmon", "prawn", "shrimp", "tofu", "paneer", "cheese", "ricotta", "mozzarella",
  "parmesan", "feta", "halloumi", "yogurt", "rice", "pasta", "noodle", "noodles",
  "spaghetti", "fettuccine", "linguine", "bread", "sourdough", "brioche", "tortilla",
  "pita", "garlic", "onion", "tomato", "potato", "carrot", "spinach", "kale",
  "broccoli", "cucumber", "avocado", "chickpea", "lentil", "bean", "beans", "corn",
  "mushroom", "pepper", "chili", "ginger", "lemon", "lime", "mango", "apple",
  "banana", "berry", "berries", "strawberry", "blueberry", "raspberry", "chocolate",
  "cocoa", "vanilla", "cinnamon", "cumin", "turmeric", "paprika", "oregano",
  "basil", "parsley", "cilantro", "mint", "rosemary", "thyme", "cardamom", "curry",
  "masala", "tea", "chai", "coffee", "espresso", "matcha", "juice", "smoothie",
  "lassi", "water", "broth", "stock", "sauce", "pesto", "tahini", "hummus",
  "mayo", "honey", "maple", "syrup", "vinegar", "soy", "soup", "salad", "cake",
  "cookie", "pie", "tart", "brownie", "pancake", "sandwich", "wrap", "shawarma",
  "taco", "pizza", "lasagna", "curry", "stew", "biryani", "roti", "naan", "ice cream",
  "icecream", "dessert", "snack", "breakfast", "lunch", "dinner", "vegan", "dish",
  "meal", "flavor", "tasty", "delicious", "crispy", "creamy", "spicy", "sweet",
  "savory", "almond", "walnut", "cashew", "peanut", "sesame", "coconut", "oat",
];

export const hasInappropriateWords = (text) => {
  if (!text) return false;
  return BLOCKED_WORDS_REGEX.test(String(text));
};

export const moderateText = (text, label = "Text") => {
  if (hasInappropriateWords(text)) {
    return {
      valid: false,
      message: `${label} contains inappropriate or non-food spam words that are not allowed.`,
    };
  }
  return { valid: true };
};

export const validateRecipeContent = ({ title = "", description = "", ingredients = [], steps = [], tags = [] }) => {
  const ingList = Array.isArray(ingredients) ? ingredients : [ingredients];
  const stepList = Array.isArray(steps) ? steps : [steps];
  const tagList = Array.isArray(tags) ? tags : [tags];

  const allText = [title, description, ...ingList, ...stepList, ...tagList].join(" ");

  if (hasInappropriateWords(allText)) {
    return {
      valid: false,
      message: "Inappropriate, offensive, or spam words are not allowed on RecipeHub.",
    };
  }

  const lower = allText.toLowerCase();
  let matchCount = 0;
  for (const kw of CULINARY_KEYWORDS) {
    if (lower.includes(kw)) {
      matchCount += 1;
      if (matchCount >= 2) break;
    }
  }

  if (matchCount < 2) {
    return {
      valid: false,
      message:
        "Only cooking, food, and beverage recipes are allowed. Please include real ingredients and cooking steps.",
    };
  }

  return { valid: true };
};
