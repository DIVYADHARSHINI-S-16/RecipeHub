import { useState } from "react";
import { Link } from "react-router-dom";
import { FiX, FiPlus, FiSearch, FiShoppingBag, FiClock, FiCheckCircle, FiAlertCircle } from "react-icons/fi";
import toast from "react-hot-toast";
import { matchRecipesByFridge } from "../../api/recipeService";
import { useShoppingList } from "../../context/ShoppingListContext";
import { formatCookingTime } from "../../utils/formatTime";

const QUICK_STAPLES = [
  "Eggs",
  "Chicken",
  "Garlic",
  "Tomato",
  "Onion",
  "Milk",
  "Butter",
  "Cheese",
  "Pasta",
  "Rice",
  "Chickpeas",
  "Spinach",
  "Lemon",
  "Chocolate",
  "Flour",
  "Olive Oil",
];

const FridgeMatcherModal = ({ open, onClose }) => {
  const { addIngredients } = useShoppingList();
  const [selected, setSelected] = useState([]);
  const [inputVal, setInputVal] = useState("");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const toggleIngredient = (item) => {
    const normalized = item.trim();
    if (!normalized) return;
    setSelected((prev) =>
      prev.some((p) => p.toLowerCase() === normalized.toLowerCase())
        ? prev.filter((p) => p.toLowerCase() !== normalized.toLowerCase())
        : [...prev, normalized]
    );
  };

  const handleAddCustom = (e) => {
    e.preventDefault();
    const parts = inputVal
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);
    if (!parts.length) return;

    setSelected((prev) => {
      const next = [...prev];
      parts.forEach((part) => {
        if (!next.some((p) => p.toLowerCase() === part.toLowerCase())) {
          next.push(part);
        }
      });
      return next;
    });
    setInputVal("");
  };

  const handleSearch = async () => {
    if (!selected.length) {
      toast.error("Select or type at least one ingredient");
      return;
    }
    setLoading(true);
    try {
      const data = await matchRecipesByFridge(selected, 12);
      setResults(data.recipes || []);
    } catch (err) {
      toast.error(err.response?.data?.message || err.friendlyMessage || "Could not match ingredients");
    } finally {
      setLoading(false);
    }
  };

  const fallbackImage =
    "https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=500&auto=format&fit=crop&q=60";

  return (
    <div className="print:hidden fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl max-h-[90vh] bg-white dark:bg-gray-900 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
          <div>
            <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
              <span>🧊</span> What&apos;s in My Fridge?
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
              Pick ingredients you already have to find recipes ranked by match %
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition"
            aria-label="Close fridge matcher"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Custom Ingredient Input */}
          <form onSubmit={handleAddCustom} className="flex gap-2">
            <input
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="Type ingredients (e.g. avocado, mango, cumin) and press Enter..."
              className="input-field"
            />
            <button
              type="submit"
              className="shrink-0 flex items-center gap-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-sm font-medium text-gray-700 dark:text-gray-200 hover:border-primary-500 hover:text-primary-600 transition"
            >
              <FiPlus size={15} /> Add
            </button>
          </form>

          {/* Quick Pantry Staples */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2">
              Quick Pantry Staples
            </p>
            <div className="flex flex-wrap gap-2">
              {QUICK_STAPLES.map((item) => {
                const active = selected.some((s) => s.toLowerCase() === item.toLowerCase());
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleIngredient(item)}
                    className={`text-xs font-medium px-3 py-1.5 rounded-full border transition ${
                      active
                        ? "bg-primary-600 border-primary-600 text-white"
                        : "border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-primary-500"
                    }`}
                  >
                    {active ? `✓ ${item}` : `+ ${item}`}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Pantry Bar */}
          {selected.length > 0 && (
            <div className="bg-gray-50 dark:bg-gray-800/70 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {selected.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300"
                  >
                    {item}
                    <button
                      type="button"
                      onClick={() => toggleIngredient(item)}
                      aria-label={`Remove ${item}`}
                    >
                      <FiX size={12} />
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelected([]);
                    setResults(null);
                  }}
                  className="text-xs text-gray-500 hover:text-red-500 transition"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={handleSearch}
                  disabled={loading}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium transition disabled:opacity-50"
                >
                  <FiSearch size={14} />
                  {loading ? "Matching..." : "Find Recipes"}
                </button>
              </div>
            </div>
          )}

          {/* Results */}
          {results !== null && (
            <div className="space-y-3 pt-2">
              <h3 className="text-sm font-bold text-gray-700 dark:text-gray-200">
                {results.length === 0
                  ? "No matching recipes found — try adding more staples."
                  : `Top ${results.length} Matching Recipe${results.length === 1 ? "" : "s"}`}
              </h3>

              {results.map((recipe) => (
                <div
                  key={recipe._id}
                  className="border border-gray-200 dark:border-gray-800 rounded-xl p-4 bg-white dark:bg-gray-800/40 flex flex-col sm:flex-row gap-4"
                >
                  <img
                    src={recipe.image?.url || fallbackImage}
                    alt={recipe.title}
                    onError={(e) => {
                      if (e.currentTarget.src !== fallbackImage) e.currentTarget.src = fallbackImage;
                    }}
                    className="w-full sm:w-28 h-28 rounded-lg object-cover shrink-0"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link
                        to={`/recipes/${recipe._id}`}
                        onClick={onClose}
                        className="text-base font-bold text-gray-800 dark:text-gray-100 hover:text-primary-600 transition"
                      >
                        {recipe.title}
                      </Link>
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          recipe.matchPercent >= 60
                            ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400"
                            : "bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300"
                        }`}
                      >
                        {recipe.matchPercent}% Match ({recipe.matchCount}/{recipe.totalIngredients})
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400 mt-1">
                      <span>{recipe.category}</span>
                      <span>• {recipe.difficulty || "Medium"}</span>
                      <span className="flex items-center gap-1">
                        • <FiClock /> {formatCookingTime(recipe.cookingTime)}
                      </span>
                    </div>

                    <div className="mt-2.5 space-y-1.5 text-xs">
                      <p className="text-green-600 dark:text-green-400 flex items-start gap-1.5">
                        <FiCheckCircle className="mt-0.5 shrink-0" />
                        <span>
                          <strong>You have:</strong> {recipe.matchedIngredients.join(", ")}
                        </span>
                      </p>
                      {recipe.missingIngredients.length > 0 && (
                        <p className="text-amber-600 dark:text-amber-400 flex items-start gap-1.5">
                          <FiAlertCircle className="mt-0.5 shrink-0" />
                          <span>
                            <strong>Missing ({recipe.missingIngredients.length}):</strong>{" "}
                            {recipe.missingIngredients.slice(0, 4).join(", ")}
                            {recipe.missingIngredients.length > 4
                              ? ` +${recipe.missingIngredients.length - 4} more`
                              : ""}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 mt-3">
                      <Link
                        to={`/recipes/${recipe._id}`}
                        onClick={onClose}
                        className="px-3 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-medium transition"
                      >
                        Open Recipe
                      </Link>
                      {recipe.missingIngredients.length > 0 && (
                        <button
                          type="button"
                          onClick={() => addIngredients(recipe.title, recipe.missingIngredients)}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:border-primary-500 hover:text-primary-600 text-xs font-medium transition"
                        >
                          <FiShoppingBag size={12} /> Add Missing to Shopping List
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FridgeMatcherModal;
