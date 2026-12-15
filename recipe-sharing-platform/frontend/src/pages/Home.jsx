import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import SearchBar from "../components/common/SearchBar";
import CategoryFilter from "../components/common/CategoryFilter";
import RecipeList from "../components/recipe/RecipeList";
import FridgeMatcherModal from "../components/recipe/FridgeMatcherModal";
import useDebounce from "../hooks/useDebounce";
import { useGuide } from "../context/GuideContext";
import { fetchRecipes, fetchChefs } from "../api/recipeService";
import { DIFFICULTIES, FOOD_STYLES, SORT_OPTIONS, TIME_FILTERS } from "../utils/constants";

const CACHE_TTL_MS = 5 * 60 * 1000;

const getCacheKey = ({ search, category, difficulty, foodStyle, chef, maxTime, sort, page }) =>
  `recipehub_cache::${JSON.stringify({ search, category, difficulty, foodStyle, chef, maxTime, sort, page })}`;

const readCache = (key) => {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() - parsed.savedAt > CACHE_TTL_MS) return null;
    return parsed.data;
  } catch {
    return null;
  }
};

const writeCache = (key, data) => {
  try {
    sessionStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), data }));
  } catch {
    // Ignore storage quota errors
  }
};

const Home = () => {
  const { maybeStartFirstTimeTour } = useGuide();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [difficulty, setDifficulty] = useState("All");
  const [foodStyle, setFoodStyle] = useState("All");
  const [chef, setChef] = useState(() => searchParams.get("chef") || "All");
  const [chefs, setChefs] = useState([]);
  const [maxTime, setMaxTime] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [fridgeOpen, setFridgeOpen] = useState(false);

  const [recipes, setRecipes] = useState([]);
  const [totalRecipes, setTotalRecipes] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [slowLoading, setSlowLoading] = useState(false);
  const [error, setError] = useState("");

  const debouncedSearch = useDebounce(search, 500);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, category, difficulty, foodStyle, chef, maxTime, sort]);

  useEffect(() => {
    const urlChef = searchParams.get("chef");
    if (urlChef && urlChef !== chef) {
      setChef(urlChef);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchChefs()
      .then((list) => setChefs(Array.isArray(list) ? list : []))
      .catch(() => {});
  }, []);

  const loadRecipes = useCallback(async () => {
    const queryParams = {
      search: debouncedSearch,
      category,
      difficulty,
      foodStyle,
      chef,
      maxTime,
      sort,
      page,
      limit: 9,
    };
    const cacheKey = getCacheKey(queryParams);
    const cached = readCache(cacheKey);

    if (cached) {
      setRecipes(cached.recipes);
      setTotalRecipes(cached.totalRecipes ?? cached.recipes.length);
      setTotalPages(cached.totalPages);
      setLoading(false);
      setError("");
    } else {
      setLoading(true);
    }

    setSlowLoading(false);
    const slowTimer = !cached ? setTimeout(() => setSlowLoading(true), 2500) : null;

    try {
      const data = await fetchRecipes(queryParams);
      setRecipes(data.recipes);
      setTotalRecipes(data.totalRecipes ?? data.recipes.length);
      setTotalPages(data.totalPages);
      setError("");
      writeCache(cacheKey, data);
    } catch (err) {
      if (!cached) {
        setError(
          err.response?.data?.message ||
            err.friendlyMessage ||
            "Failed to load recipes. Please try again."
        );
      }
    } finally {
      if (slowTimer) clearTimeout(slowTimer);
      setSlowLoading(false);
      setLoading(false);
    }
  }, [debouncedSearch, category, difficulty, foodStyle, chef, maxTime, sort, page]);

  useEffect(() => {
    loadRecipes();
  }, [loadRecipes]);

  useEffect(() => {
    if (!loading && !error && recipes.length > 0) {
      maybeStartFirstTimeTour();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, error, recipes.length]);

  const hasActiveFilters =
    search ||
    category !== "All" ||
    difficulty !== "All" ||
    foodStyle !== "All" ||
    chef !== "All" ||
    maxTime ||
    sort !== "newest";

  const clearFilters = () => {
    setSearch("");
    setCategory("All");
    setDifficulty("All");
    setFoodStyle("All");
    setChef("All");
    if (searchParams.has("chef")) setSearchParams({});
    setMaxTime("");
    setSort("newest");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="text-center mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-800 dark:text-gray-100">
          Discover Delicious Recipes
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-2">
          Search by dish or ingredient, filter by time, and cook step-by-step
        </p>
      </div>

      <div
        data-tour="search-filters"
        className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <SearchBar value={search} onChange={setSearch} />
          <button
            type="button"
            data-tour="fridge-matcher"
            onClick={() => setFridgeOpen(true)}
            className="shrink-0 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-primary-300 dark:border-primary-700 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 hover:bg-primary-100 dark:hover:bg-primary-900/40 text-sm font-medium transition"
          >
            <span>🧊</span> What&apos;s in My Fridge?
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={chef}
            onChange={(e) => {
              const val = e.target.value;
              setChef(val);
              if (val === "All") {
                setSearchParams({});
              } else {
                setSearchParams({ chef: val });
              }
            }}
            aria-label="Filter by chef"
            className="px-3 py-2.5 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="All">All Chefs</option>
            {chefs.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name} ({c.recipeCount})
              </option>
            ))}
          </select>

          <select
            value={foodStyle}
            onChange={(e) => setFoodStyle(e.target.value)}
            aria-label="Filter by food style"
            className="px-3 py-2.5 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="All">All Styles</option>
            {FOOD_STYLES.map((style) => (
              <option key={style} value={style}>
                {style}
              </option>
            ))}
          </select>

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            aria-label="Filter by difficulty"
            className="px-3 py-2.5 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="All">All Levels</option>
            {DIFFICULTIES.map((diff) => (
              <option key={diff} value={diff}>
                {diff}
              </option>
            ))}
          </select>

          <select
            value={maxTime}
            onChange={(e) => setMaxTime(e.target.value)}
            aria-label="Filter by cooking time"
            className="px-3 py-2.5 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            {TIME_FILTERS.map((tf) => (
              <option key={tf.label} value={tf.value}>
                {tf.label}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort recipes"
            className="px-3 py-2.5 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mb-6">
        <CategoryFilter selectedCategory={category} onChange={setCategory} />
      </div>

      {!loading && !error && (
        <div className="flex items-center justify-between mb-5 text-sm text-gray-500 dark:text-gray-400">
          <span>
            Showing {recipes.length} of {totalRecipes} {totalRecipes === 1 ? "recipe" : "recipes"}
          </span>
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="text-primary-600 font-medium hover:underline"
            >
              Reset filters
            </button>
          )}
        </div>
      )}

      <div data-tour="recipe-grid">
        <RecipeList
          recipes={recipes}
          loading={loading}
          error={error}
          onRetry={loadRecipes}
          slowLoading={slowLoading}
        />
      </div>

      <FridgeMatcherModal open={fridgeOpen} onClose={() => setFridgeOpen(false)} />

      {!loading && !error && totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 mt-10">
          <button
            onClick={() => setPage((p) => Math.max(p - 1, 1))}
            disabled={page === 1}
            className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 disabled:opacity-40 hover:border-primary-500 hover:text-primary-600 transition"
          >
            Prev
          </button>
          <span className="text-gray-600 dark:text-gray-300 text-sm">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
            disabled={page === totalPages}
            className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 disabled:opacity-40 hover:border-primary-500 hover:text-primary-600 transition"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default Home;
