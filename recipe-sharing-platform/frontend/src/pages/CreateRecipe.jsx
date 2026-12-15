import { useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import { useState } from "react";
import RecipeForm from "../components/recipe/RecipeForm";
import { createRecipeRequest } from "../api/recipeService";

const CreateRecipe = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [duplicateInfo, setDuplicateInfo] = useState(null);

  const handleSubmit = async (payload) => {
    setLoading(true);
    setDuplicateInfo(null);
    try {
      const recipe = await createRecipeRequest(payload);
      if (recipe.replacedDuplicate) {
        toast.success(
          `Published! Your ${recipe.foodStyle} version is more complete and replaced the earlier version.`
        );
      } else {
        toast.success("Recipe published!");
      }
      navigate(`/recipes/${recipe._id}`);
    } catch (error) {
      const data = error.response?.data;
      if (error.response?.status === 409 && data?.duplicateFound) {
        setDuplicateInfo(data);
        toast.error("A higher-quality version of this dish already exists");
      } else {
        toast.error(data?.message || error.friendlyMessage || "Failed to create recipe");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 dark:text-gray-100">Share a New Recipe 🍳</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Fill in the details below to publish your recipe</p>
      </div>

      {duplicateInfo && (
        <div className="mb-6 p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-amber-800 dark:text-amber-200">
            <p className="font-semibold">{duplicateInfo.message}</p>
            <p className="text-xs mt-0.5 opacity-85">
              You can improve your recipe&apos;s detail/style, save it as Private/Family mode, or view the existing recipe.
            </p>
          </div>
          {duplicateInfo.existingRecipeId && (
            <Link
              to={`/recipes/${duplicateInfo.existingRecipeId}`}
              className="px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold transition"
            >
              View Better Version
            </Link>
          )}
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md p-5 sm:p-8">
        <RecipeForm onSubmit={handleSubmit} loading={loading} submitLabel="Publish Recipe" />
      </div>
    </div>
  );
};

export default CreateRecipe;
