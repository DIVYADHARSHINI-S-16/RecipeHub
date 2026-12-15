import { Link } from "react-router-dom";
import { FiClock, FiUser, FiHeart, FiStar } from "react-icons/fi";
import { formatCookingTime } from "../../utils/formatTime";
import useAuth from "../../hooks/useAuth";

const RecipeCard = ({ recipe }) => {
  const { isAuthenticated, isFavorited, toggleFavorite } = useAuth();
  const fallbackImage =
    "https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=500&auto=format&fit=crop&q=60";

  const favorited = isFavorited(recipe._id);

  const handleFavoriteClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite(recipe._id);
  };

  return (
    <Link
      to={`/recipes/${recipe._id}`}
      className="group bg-white dark:bg-gray-800 rounded-2xl shadow-md hover:shadow-xl overflow-hidden transition-all duration-300 hover:-translate-y-1 flex flex-col"
    >
      <div className="relative h-48 overflow-hidden">
        <img
          src={recipe.image?.url || fallbackImage}
          alt={recipe.title}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            if (e.currentTarget.src !== fallbackImage) e.currentTarget.src = fallbackImage;
          }}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <span className="absolute top-3 left-3 bg-primary-600 text-white text-xs font-semibold px-3 py-1 rounded-full">
          {recipe.category}
        </span>

        {recipe.visibility && recipe.visibility !== "public" && (
          <span className="absolute top-11 left-3 bg-gray-900/80 backdrop-blur-sm text-white text-[11px] font-medium px-2.5 py-0.5 rounded-full">
            {recipe.visibility === "private" ? "🔒 Private" : "👥 Shared"}
          </span>
        )}

        {recipe.difficulty && (
          <span className="absolute bottom-3 left-3 bg-black/65 backdrop-blur-sm text-white text-xs font-medium px-2.5 py-0.5 rounded-full">
            {recipe.difficulty}
          </span>
        )}

        {recipe.reviewCount > 0 && (
          <span className="absolute bottom-3 right-3 bg-white/95 dark:bg-gray-900/90 text-gray-800 dark:text-gray-100 text-xs font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
            <FiStar size={12} className="fill-amber-400 text-amber-400" />
            {recipe.averageRating}
          </span>
        )}

        {isAuthenticated && (
          <button
            onClick={handleFavoriteClick}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 dark:bg-gray-900/90 flex items-center justify-center hover:scale-110 transition-transform shadow-sm"
            aria-label={favorited ? "Remove from favorites" : "Add to favorites"}
          >
            <FiHeart
              size={16}
              className={favorited ? "fill-red-500 text-red-500" : "text-gray-500 dark:text-gray-300"}
            />
          </button>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 line-clamp-1">{recipe.title}</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-2 flex-1">{recipe.description}</p>

        <div className="flex items-center justify-between mt-4 text-sm text-gray-500 dark:text-gray-400">
          <div className="flex items-center gap-1">
            <FiClock className="text-primary-600" />
            <span>{formatCookingTime(recipe.cookingTime)}</span>
          </div>
          <div className="flex items-center gap-1">
            <FiUser className="text-primary-600" />
            <span className="line-clamp-1 max-w-[110px]">{recipe.author?.name || "Unknown"}</span>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default RecipeCard;
