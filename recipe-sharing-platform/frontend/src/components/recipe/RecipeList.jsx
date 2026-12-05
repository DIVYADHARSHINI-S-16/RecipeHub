import { FiRefreshCw, FiAlertCircle } from "react-icons/fi";
import RecipeCard from "./RecipeCard";

const RecipeList = ({ recipes, loading, error, onRetry, slowLoading }) => {
  if (loading) {
    return (
      <div>
        {slowLoading && (
          <div className="mb-4 text-center text-sm text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 py-2 px-4 rounded-xl">
            Waking up the recipe server... this can take a few seconds on first load.
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white dark:bg-gray-800 rounded-2xl shadow-md overflow-hidden animate-pulse">
              <div className="h-48 bg-gray-200 dark:bg-gray-700" />
              <div className="p-4 space-y-3">
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-full" />
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-2xl shadow-sm px-4">
        <FiAlertCircle className="mx-auto text-red-500 mb-3" size={36} />
        <p className="text-red-500 font-medium mb-4">{error}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium transition"
          >
            <FiRefreshCw size={15} /> Try Again
          </button>
        )}
      </div>
    );
  }

  if (!recipes || recipes.length === 0) {
    return (
      <div className="text-center py-16">
        <p className="text-4xl mb-3">🍽️</p>
        <p className="text-gray-500 dark:text-gray-400 font-medium">
          No recipes found. Try a different search or filter.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {recipes.map((recipe, index) => (
        <div
          key={recipe._id}
          data-tour={index === 0 ? "first-recipe-card" : undefined}
          className="flex flex-col"
        >
          <RecipeCard recipe={recipe} />
        </div>
      ))}
    </div>
  );
};

export default RecipeList;
