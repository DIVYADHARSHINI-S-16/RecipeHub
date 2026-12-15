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

const CULINARY_HINT_REGEX =
  /\b(cook|bake|boil|simmer|fry|roast|grill|saute|steam|whisk|mix|blend|chop|slice|dice|marinate|season|serve|preheat|stir|pour|fold|toast|knead|cup|cups|tbsp|tsp|oz|lb|gram|kg|ml|clove|flour|sugar|salt|pepper|oil|butter|milk|cream|egg|chicken|beef|fish|salmon|prawn|tofu|paneer|cheese|rice|pasta|noodle|bread|garlic|onion|tomato|potato|carrot|spinach|lemon|lime|mango|apple|banana|chocolate|cocoa|vanilla|cinnamon|cumin|curry|masala|tea|coffee|juice|smoothie|sauce|soup|salad|cake|cookie|sandwich|wrap|shawarma|taco|pizza|dish|meal|recipe|food|drink)\b/i;

export const hasInappropriateWords = (text) => {
  if (!text) return false;
  return BLOCKED_WORDS_REGEX.test(String(text));
};

export const isFoodRelatedText = ({ title = "", description = "", ingredients = [], steps = [] }) => {
  const combined = [title, description, ...(ingredients || []), ...(steps || [])].join(" ");
  if (hasInappropriateWords(combined)) {
    return {
      valid: false,
      message: "Inappropriate, offensive, or spam words are not allowed.",
    };
  }
  const matches = combined.match(new RegExp(CULINARY_HINT_REGEX.source, "gi")) || [];
  const uniqueMatches = new Set(matches.map((m) => m.toLowerCase()));
  if (uniqueMatches.size < 2) {
    return {
      valid: false,
      message: "Please enter a valid food, cooking, or beverage recipe with real ingredients and steps.",
    };
  }
  return { valid: true };
};
