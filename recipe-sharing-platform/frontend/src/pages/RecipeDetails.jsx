import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams, Link } from "react-router-dom";
import {
  FiClock,
  FiUser,
  FiEdit2,
  FiTrash2,
  FiArrowLeft,
  FiCheck,
  FiMinus,
  FiPlus,
  FiUsers,
  FiPrinter,
  FiHeart,
  FiStar,
  FiPlay,
  FiShoppingBag,
  FiShare2,
} from "react-icons/fi";
import toast from "react-hot-toast";
import Loader from "../components/common/Loader";
import ConfirmDialog from "../components/common/ConfirmDialog";
import Reviews from "../components/recipe/Reviews";
import CookModeModal from "../components/recipe/CookModeModal";
import NutritionCard from "../components/recipe/NutritionCard";
import { fetchRecipeById, deleteRecipeRequest } from "../api/recipeService";
import { scaleIngredientText } from "../utils/scaleIngredient";
import { formatCookingTime } from "../utils/formatTime";
import { estimateRecipeNutrition } from "../utils/estimateNutrition";
import useAuth from "../hooks/useAuth";
import { useShoppingList } from "../context/ShoppingListContext";

const RecipeDetails = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const accessCode = searchParams.get("access") || "";
  const navigate = useNavigate();
  const { user, isAuthenticated, isFavorited, toggleFavorite } = useAuth();
  const { addIngredients } = useShoppingList();

  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showConfirm, setShowConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [servings, setServings] = useState(4);
  const [cookModeOpen, setCookModeOpen] = useState(false);
  const [ratingSummary, setRatingSummary] = useState({ averageRating: 0, reviewCount: 0 });

  const fallbackImage =
    "https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=1200&auto=format&fit=crop&q=60";

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await fetchRecipeById(id, accessCode);
        setRecipe(data);
        setServings(data.servings || 4);
        setRatingSummary({
          averageRating: data.averageRating || 0,
          reviewCount: data.reviewCount || 0,
        });
      } catch (err) {
        toast.error(err.response?.data?.message || "Recipe not found");
        navigate("/");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, accessCode, navigate]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteRecipeRequest(id);
      toast.success("Recipe deleted");
      navigate("/profile");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete recipe");
    } finally {
      setDeleting(false);
      setShowConfirm(false);
    }
  };

  if (loading) return <Loader />;
  if (!recipe) return null;

  const isOwner = isAuthenticated && user?._id === recipe.author?._id;
  const favorited = isFavorited(recipe._id);

  const baseServings = recipe.servings || 4;
  const ratio = servings / baseServings;

  const decreaseServings = () => setServings((prev) => Math.max(1, prev - 1));
  const increaseServings = () => setServings((prev) => Math.min(50, prev + 1));

  const scaledIngredients = recipe.ingredients.map((ing) => scaleIngredientText(ing, ratio));
  const nutrition = estimateRecipeNutrition(recipe.ingredients, baseServings);

  const handlePrint = () => {
    const wasDark = document.documentElement.classList.contains("dark");
    if (wasDark) document.documentElement.classList.remove("dark");

    const restoreTheme = () => {
      if (wasDark) document.documentElement.classList.add("dark");
      window.removeEventListener("afterprint", restoreTheme);
    };
    window.addEventListener("afterprint", restoreTheme);

    window.print();
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <button
        onClick={() => navigate(-1)}
        className="print:hidden flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-primary-600 mb-6 transition"
      >
        <FiArrowLeft /> Back
      </button>

      <div className="print:h-48 relative w-full h-64 sm:h-96 rounded-2xl overflow-hidden mb-6">
        <img
          src={recipe.image?.url || fallbackImage}
          alt={recipe.title}
          onError={(e) => {
            if (e.currentTarget.src !== fallbackImage) e.currentTarget.src = fallbackImage;
          }}
          className="w-full h-full object-cover"
        />
        <span className="print:hidden absolute top-4 left-4 bg-primary-600 text-white text-xs font-semibold px-3 py-1.5 rounded-full">
          {recipe.category}
        </span>
        {recipe.difficulty && (
          <span className="print:hidden absolute top-4 right-4 bg-black/65 backdrop-blur-sm text-white text-xs font-medium px-3 py-1.5 rounded-full">
            {recipe.difficulty}
          </span>
        )}
      </div>

      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-6">
        <div>
          <h1 className="print:text-black text-2xl sm:text-3xl font-bold text-gray-800 dark:text-gray-100">
            {recipe.title}
          </h1>
          <div className="print:text-black flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500 dark:text-gray-400 mt-3">
            <Link
              to={recipe.author?._id ? `/?chef=${recipe.author._id}` : "/"}
              className="flex items-center gap-1.5 hover:text-primary-600 transition"
              title="View all recipes by this chef"
            >
              <FiUser className="text-primary-600" /> {recipe.author?.name || "Unknown"}
            </Link>
            {recipe.foodStyle && (
              <span className="print:text-black px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-xs font-medium">
                {recipe.foodStyle}
              </span>
            )}
            {recipe.visibility && recipe.visibility !== "public" && (
              <span className="print:hidden px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 text-xs font-medium">
                {recipe.visibility === "private" ? "🔒 Private (Only Me)" : "👥 Family & Friends"}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <FiClock className="text-primary-600" /> {formatCookingTime(recipe.cookingTime)}
            </span>
            <span className="print:hidden flex items-center gap-1.5">
              <FiUsers className="text-primary-600" /> Serves {baseServings}
            </span>
            {nutrition.calories > 0 && (
              <span className="print:text-black flex items-center gap-1 font-medium text-primary-600">
                ~{nutrition.calories} kcal / serving
              </span>
            )}
            {ratingSummary.reviewCount > 0 && (
              <span className="print:hidden flex items-center gap-1 text-amber-500 font-medium">
                <FiStar className="fill-amber-400" /> {ratingSummary.averageRating} ({ratingSummary.reviewCount})
              </span>
            )}
            <span className="hidden print:inline-flex items-center gap-1.5">
              {recipe.category}
            </span>
          </div>

          {recipe.tags?.length > 0 && (
            <div className="print:hidden flex flex-wrap gap-1.5 mt-3">
              {recipe.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-xs px-2.5 py-0.5 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600 font-medium"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        <div data-tour="details-actions" className="print:hidden flex flex-wrap gap-2 shrink-0">
          <button
            onClick={() => setCookModeOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white transition text-sm font-medium"
          >
            <FiPlay size={14} /> Cook Mode
          </button>

          {isAuthenticated && (
            <button
              onClick={() => toggleFavorite(recipe._id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg border transition text-sm font-medium ${
                favorited
                  ? "border-red-300 bg-red-50 dark:bg-red-900/20 text-red-500"
                  : "border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-red-400 hover:text-red-500"
              }`}
            >
              <FiHeart size={14} className={favorited ? "fill-red-500" : ""} />
              {favorited ? "Saved" : "Save"}
            </button>
          )}

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-primary-500 hover:text-primary-600 transition text-sm font-medium"
          >
            <FiPrinter size={14} /> Print
          </button>

          {isOwner && recipe.visibility === "shared" && recipe.shareCode && (
            <button
              type="button"
              onClick={async () => {
                const inviteUrl = `${window.location.origin}/recipes/${recipe._id}?access=${recipe.shareCode}`;
                try {
                  await navigator.clipboard.writeText(inviteUrl);
                  toast.success("Private invite link copied for relatives & friends!");
                } catch {
                  toast.error("Could not copy invite link");
                }
              }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 text-sm font-medium transition"
            >
              <FiShare2 size={14} /> Copy Invite Link
            </button>
          )}

          {isOwner && (
            <>
              <Link
                to={`/recipes/${recipe._id}/edit`}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-primary-500 hover:text-primary-600 transition text-sm font-medium"
              >
                <FiEdit2 size={14} /> Edit
              </Link>
              <button
                onClick={() => setShowConfirm(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-red-200 dark:border-red-900 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition text-sm font-medium"
              >
                <FiTrash2 size={14} /> Delete
              </button>
            </>
          )}
        </div>
      </div>

      <p className="print:text-black text-gray-600 dark:text-gray-300 leading-relaxed mb-8">
        {recipe.description}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1">
          <div className="print:static print:max-h-none print:overflow-visible md:sticky md:top-20 md:self-start md:max-h-[calc(100vh-6rem)] md:overflow-y-auto md:pr-1 space-y-6">
            <div className="print:shadow-none print:border print:border-gray-300 print:bg-white bg-white dark:bg-gray-800 rounded-2xl shadow-md p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="print:text-black text-lg font-bold text-gray-800 dark:text-gray-100">
                Ingredients
              </h2>
            </div>

            <div
              data-tour="details-servings"
              className="print:hidden flex items-center justify-between bg-gray-50 dark:bg-gray-900 rounded-xl px-3 py-2.5 mb-4"
            >
              <span className="text-sm font-medium text-gray-600 dark:text-gray-300 flex items-center gap-1.5">
                <FiUsers className="text-primary-600" /> Servings
              </span>
              <div className="flex items-center gap-3">
                <button
                  onClick={decreaseServings}
                  disabled={servings <= 1}
                  className="w-7 h-7 flex items-center justify-center rounded-full border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-primary-500 hover:text-primary-600 disabled:opacity-40 disabled:cursor-not-allowed transition"
                  aria-label="Decrease servings"
                >
                  <FiMinus size={14} />
                </button>
                <span className="w-6 text-center text-sm font-semibold text-gray-800 dark:text-gray-100">
                  {servings}
                </span>
                <button
                  onClick={increaseServings}
                  disabled={servings >= 50}
                  className="w-7 h-7 flex items-center justify-center rounded-full border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-primary-500 hover:text-primary-600 disabled:opacity-40 disabled:cursor-not-allowed transition"
                  aria-label="Increase servings"
                >
                  <FiPlus size={14} />
                </button>
              </div>
            </div>

            <p className="hidden print:block print:text-black text-sm mb-4">
              Serves {servings}
              {ratio !== 1 ? ` (scaled from ${baseServings})` : ""}
            </p>
            {ratio !== 1 && (
              <button
                onClick={() => setServings(baseServings)}
                className="print:hidden text-xs text-primary-600 hover:underline -mt-2 mb-4 block"
              >
                Reset to original ({baseServings} servings)
              </button>
            )}

            <ul className="space-y-2.5">
              {scaledIngredients.map((ingredient, index) => (
                <li
                  key={index}
                  className="print:text-black flex items-start gap-2 text-sm text-gray-600 dark:text-gray-300"
                >
                  <FiCheck className="text-primary-600 mt-0.5 shrink-0" />
                  <span>{ingredient}</span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              data-tour="details-shopping"
              onClick={() => addIngredients(recipe.title, scaledIngredients)}
              className="print:hidden mt-5 w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-primary-200 dark:border-primary-800 bg-primary-50 dark:bg-primary-900/20 text-primary-600 hover:bg-primary-100 dark:hover:bg-primary-900/40 text-sm font-medium transition"
            >
              <FiShoppingBag size={15} /> Add to Shopping List
            </button>
          </div>

          <NutritionCard nutrition={nutrition} />
          </div>
        </div>

        <div className="md:col-span-2">
          <h2 className="print:text-black text-lg font-bold text-gray-800 dark:text-gray-100 mb-4">
            Preparation Steps
          </h2>
          <ol className="space-y-4">
            {recipe.steps.map((step, index) => (
              <li
                key={index}
                className="print:shadow-none print:border print:border-gray-300 print:bg-white flex gap-4 bg-white dark:bg-gray-800 rounded-xl shadow-sm p-4"
              >
                <span className="print:text-black print:bg-transparent print:border print:border-gray-400 shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-primary-600 text-white font-semibold text-sm">
                  {index + 1}
                </span>
                <p className="print:text-black text-gray-600 dark:text-gray-300 leading-relaxed pt-1">
                  {step}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div data-tour="details-reviews">
        <Reviews recipeId={recipe._id} accessCode={accessCode} onSummaryChange={setRatingSummary} />
      </div>

      <CookModeModal
        open={cookModeOpen}
        onClose={() => setCookModeOpen(false)}
        recipe={recipe}
        ratio={ratio}
      />

      <ConfirmDialog
        open={showConfirm}
        title="Delete Recipe"
        message="This action cannot be undone. Are you sure you want to delete this recipe?"
        onConfirm={handleDelete}
        onCancel={() => setShowConfirm(false)}
        loading={deleting}
      />
    </div>
  );
};

export default RecipeDetails;
