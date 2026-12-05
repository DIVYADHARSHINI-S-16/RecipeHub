import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  FiX,
  FiCompass,
  FiSearch,
  FiBookOpen,
  FiPlusCircle,
  FiUser,
  FiLogIn,
  FiPlay,
} from "react-icons/fi";
import { useGuide } from "../../context/GuideContext";
import useAuth from "../../hooks/useAuth";

const PAGE_GUIDES = [
  {
    id: "home",
    label: "Home",
    icon: FiSearch,
    title: "Home — Discover & Match Recipes",
    summary: "Browse all 80+ recipes, search by ingredient, or find dishes using what you already have in your fridge.",
    steps: [
      {
        title: "1. Search by Dish, Ingredient, or Tag",
        detail: "Type any keyword like 'garlic', 'pasta', or 'Quick' in the search bar to filter recipes instantly.",
      },
      {
        title: "2. Filter by Category, Difficulty & Time",
        detail: "Use the Easy/Medium/Hard dropdown, Under 15m/30m/1 hr time filter, Sort menu, and category pills.",
      },
      {
        title: "3. What's in My Fridge?",
        detail: "Click the 'What's in My Fridge?' button to pick ingredients you have on hand and see recipes ranked by match % plus missing items.",
      },
      {
        title: "4. Save Favorites & Open Details",
        detail: "Click the heart icon on any card to save it to your Profile, or click the card to open full steps, Cook Mode, and Shopping List.",
      },
    ],
  },
  {
    id: "details",
    label: "Recipe Details",
    icon: FiBookOpen,
    title: "Recipe Details — Scale, Cook & Shop",
    summary: "Adjust serving sizes automatically, launch hands-free Cook Mode, print cleanly, or collect groceries.",
    steps: [
      {
        title: "1. Scale Servings Dynamically",
        detail: "Click '-' or '+' in the Ingredients card to recalculate fractions and quantities for your exact number of guests.",
      },
      {
        title: "2. Add to Shopping List",
        detail: "Click 'Add to Shopping List' to send the scaled ingredients straight into your Shopping Bag drawer in the navbar.",
      },
      {
        title: "3. Launch Cook Mode",
        detail: "Click 'Cook Mode' for a full-screen step-by-step view with Screen Wake Lock, arrow-key navigation, and one-click step timers.",
      },
      {
        title: "4. Rate, Review & Print",
        detail: "Scroll down to leave a 1–5 star rating and review, or click 'Print' for a clean paper-friendly recipe layout.",
      },
    ],
  },
  {
    id: "create",
    label: "Create / Edit",
    icon: FiPlusCircle,
    title: "Create & Edit Recipe",
    summary: "Publish your own dishes with photos, difficulty levels, dietary tags, ingredients, and step-by-step instructions.",
    steps: [
      {
        title: "1. Upload a Recipe Photo",
        detail: "Drag and drop or click to upload a JPG, PNG, or WEBP image (up to 5MB).",
      },
      {
        title: "2. Set Category, Difficulty & Cooking Time",
        detail: "Pick a category, Easy/Medium/Hard difficulty, hours & minutes, servings, and optional dietary/style tags.",
      },
      {
        title: "3. Add Ingredients & Numbered Steps",
        detail: "Include quantities at the start of ingredients (e.g. '1 1/2 cups flour') so the serving scaler works automatically, and mention durations in steps (e.g. '12 minutes') for Cook Mode timers.",
      },
    ],
  },
  {
    id: "profile",
    label: "Profile",
    icon: FiUser,
    title: "Profile — Your Kitchen Hub",
    summary: "Manage your bio, update your password, edit or delete your published recipes, and browse saved favorites.",
    steps: [
      {
        title: "1. Edit Profile & Password",
        detail: "Click 'Edit Profile' to update your name/bio or 'Password' to change your account password.",
      },
      {
        title: "2. Switch Between My Recipes & Saved Recipes",
        detail: "Use the tabs below your profile card to manage recipes you created or revisit recipes you hearted.",
      },
    ],
  },
  {
    id: "auth",
    label: "Login / Sign Up",
    icon: FiLogIn,
    title: "Account — Sign In to Unlock Recipes",
    summary: "RecipeHub requires an account to browse recipes, save favorites, write reviews, and publish dishes.",
    steps: [
      {
        title: "1. Create a Free Account or Login",
        detail: "Register with your name, email, and password (6+ characters), or sign in if you already have an account.",
      },
      {
        title: "2. Automatic Redirect",
        detail: "If you clicked a shared recipe link before signing in, logging in takes you straight back to that recipe.",
      },
    ],
  },
];

const detectGuideId = (pathname) => {
  if (pathname === "/login" || pathname === "/register") return "auth";
  if (pathname === "/profile") return "profile";
  if (pathname === "/recipes/create" || pathname.endsWith("/edit")) return "create";
  if (pathname.startsWith("/recipes/")) return "details";
  return "home";
};

const PageGuideModal = () => {
  const { guideOpen, setGuideOpen, startTour } = useGuide();
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState(() => detectGuideId(location.pathname));

  useEffect(() => {
    if (guideOpen) {
      setActiveTab(detectGuideId(location.pathname));
    }
  }, [guideOpen, location.pathname]);

  if (!guideOpen) return null;

  const currentGuide = PAGE_GUIDES.find((g) => g.id === activeTab) || PAGE_GUIDES[0];

  const handleStartTour = () => {
    if (!isAuthenticated) {
      setGuideOpen(false);
      navigate("/login");
      return;
    }
    if (location.pathname !== "/") {
      navigate("/");
      setTimeout(() => startTour(), 250);
    } else {
      startTour();
    }
  };

  return (
    <div className="print:hidden fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[90vh] bg-white dark:bg-gray-900 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-2.5">
            <FiCompass className="text-primary-600" size={22} />
            <div>
              <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100">
                How to Use RecipeHub
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Page-by-page guide &amp; quick tips
              </p>
            </div>
          </div>

          <button
            onClick={() => setGuideOpen(false)}
            className="p-2 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition"
            aria-label="Close guide"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Page Switcher Tabs */}
        <div className="flex items-center gap-1.5 px-6 py-3 bg-gray-50 dark:bg-gray-800/60 border-b border-gray-100 dark:border-gray-800 overflow-x-auto scrollbar-hide">
          {PAGE_GUIDES.map((g) => {
            const Icon = g.icon;
            const active = g.id === activeTab;
            return (
              <button
                key={g.id}
                onClick={() => setActiveTab(g.id)}
                className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  active
                    ? "bg-primary-600 text-white shadow-sm"
                    : "text-gray-600 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-gray-700"
                }`}
              >
                <Icon size={13} />
                {g.label}
              </button>
            );
          })}
        </div>

        {/* Guide Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div>
            <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100">
              {currentGuide.title}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {currentGuide.summary}
            </p>
          </div>

          <div className="space-y-3">
            {currentGuide.steps.map((step) => (
              <div
                key={step.title}
                className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/40"
              >
                <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                  {step.title}
                </h4>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">
                  {step.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
          {isAuthenticated ? (
            <button
              onClick={handleStartTour}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium transition"
            >
              <FiPlay size={14} /> Take Interactive Home Tour
            </button>
          ) : (
            <span className="text-xs text-gray-500 dark:text-gray-400">
              Sign in to launch the interactive Home spotlight tour.
            </span>
          )}
          <button
            onClick={() => setGuideOpen(false)}
            className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-sm font-medium text-gray-600 dark:text-gray-300 hover:border-primary-500 transition"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};

export default PageGuideModal;
