import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  FiX,
  FiCompass,
  FiSearch,
  FiBookOpen,
  FiPlusCircle,
  FiEdit3,
  FiUser,
  FiLogIn,
  FiUserPlus,
  FiPlay,
} from "react-icons/fi";
import { useGuide, detectPageKey } from "../../context/GuideContext";

const PAGE_GUIDES = [
  {
    id: "home",
    label: "Home",
    route: "/",
    icon: FiSearch,
    title: "Home — Discover & Match Recipes",
    summary: "Browse all 80+ recipes, filter by category/difficulty/time, or match ingredients from your fridge.",
    steps: [
      {
        title: "1. Search by Dish, Ingredient, or Tag",
        detail: "Type keywords like 'garlic', 'pasta', or 'Quick' in the search bar to filter recipes instantly.",
      },
      {
        title: "2. Filter by Category, Difficulty & Time",
        detail: "Use the Easy/Medium/Hard dropdown, Under 15m/30m/1 hr filter, Sort menu, and category pills.",
      },
      {
        title: "3. What's in My Fridge?",
        detail: "Click 'What's in My Fridge?' to select ingredients you have at home and see recipes ranked by match % plus missing items.",
      },
      {
        title: "4. Save Favorites & Open Details",
        detail: "Tap the heart icon on any card to save it, or click a recipe card to open Cook Mode, scaling, and reviews.",
      },
    ],
  },
  {
    id: "details",
    label: "Recipe Details",
    route: null,
    icon: FiBookOpen,
    title: "Recipe Details — Scale, Cook & Shop",
    summary: "Adjust serving sizes automatically, launch hands-free Cook Mode, print cleanly, or collect groceries.",
    steps: [
      {
        title: "1. Scale Servings Dynamically",
        detail: "Click '-' or '+' in the Ingredients card to recalculate quantities and fractions for your exact number of guests.",
      },
      {
        title: "2. Add to Shopping List",
        detail: "Click 'Add to Shopping List' to copy the scaled ingredients straight into your Shopping Bag drawer.",
      },
      {
        title: "3. Launch Cook Mode",
        detail: "Click 'Cook Mode' for a full-screen step-by-step view with Screen Wake Lock, arrow-key navigation, and one-click step timers.",
      },
      {
        title: "4. Rate, Review & Print",
        detail: "Scroll down to submit a 1–5 star review, or click 'Print' for a clean paper-friendly layout.",
      },
    ],
  },
  {
    id: "create",
    label: "Create Recipe",
    route: "/recipes/create",
    icon: FiPlusCircle,
    title: "Create Recipe — Share a New Dish",
    summary: "Publish a new recipe with a photo, difficulty level, tags, ingredients, and numbered preparation steps.",
    steps: [
      {
        title: "1. Upload a Photo",
        detail: "Drag and drop or click the upload area to attach a JPG, PNG, or WEBP photo (up to 5MB).",
      },
      {
        title: "2. Set Category, Difficulty & Time",
        detail: "Choose a category, Easy/Medium/Hard difficulty, hours & minutes, servings, and optional tags.",
      },
      {
        title: "3. Add Ingredients & Steps",
        detail: "Start ingredients with quantities (e.g. '1 1/2 cups flour') for automatic scaling, and include durations in steps (e.g. '12 minutes') for Cook Mode timers.",
      },
    ],
  },
  {
    id: "edit",
    label: "Edit Recipe",
    route: null,
    icon: FiEdit3,
    title: "Edit Recipe — Update Your Dish",
    summary: "Modify any recipe you authored—update photos, ingredients, steps, difficulty, or tags and save.",
    steps: [
      {
        title: "1. Replace or Keep Your Photo",
        detail: "Hover over the existing image and click 'Remove Image' if you want to upload a new photo.",
      },
      {
        title: "2. Adjust Details & Lists",
        detail: "Add, edit, or remove ingredients, preparation steps, and tags, then click 'Save Changes'.",
      },
    ],
  },
  {
    id: "profile",
    label: "Profile",
    route: "/profile",
    icon: FiUser,
    title: "Profile — Your Kitchen Hub",
    summary: "Manage your name/bio, change your password, edit or delete your recipes, and view saved favorites.",
    steps: [
      {
        title: "1. Edit Profile & Password",
        detail: "Click 'Edit Profile' to update your name/bio or 'Password' to set a new password.",
      },
      {
        title: "2. My Recipes vs. Saved Recipes",
        detail: "Switch tabs below your profile card to manage recipes you published or revisit recipes you hearted.",
      },
    ],
  },
  {
    id: "login",
    label: "Login",
    route: "/login",
    icon: FiLogIn,
    title: "Login — Access Recipes & Features",
    summary: "Sign in with your RecipeHub account to browse all 80+ recipes, use the Fridge Matcher, and save favorites.",
    steps: [
      {
        title: "1. Enter Your Email & Password",
        detail: "Type your registered email and password. Use the eye icon inside the password box to verify your typing.",
      },
      {
        title: "2. New User? Create an Account",
        detail: "Click 'Sign Up' below the button if you haven't created an account yet—it takes 15 seconds.",
      },
      {
        title: "3. Automatic Redirect",
        detail: "After logging in, you'll be taken straight to the recipes page (or the shared recipe link you opened).",
      },
    ],
  },
  {
    id: "register",
    label: "Sign Up",
    route: "/register",
    icon: FiUserPlus,
    title: "Sign Up — Create Your Chef Account",
    summary: "Register a free account to unlock all recipes, Cook Mode, Shopping List, reviews, and recipe publishing.",
    steps: [
      {
        title: "1. Fill Name & Valid Email",
        detail: "Enter a display name (at least 2 characters) and your email address.",
      },
      {
        title: "2. Choose & Confirm Password",
        detail: "Pick a password with at least 6 characters and re-type it in the confirmation box.",
      },
      {
        title: "3. Start Exploring",
        detail: "Click 'Sign Up' to log in automatically and begin exploring recipes.",
      },
    ],
  },
];

const PageGuideModal = () => {
  const { guideOpen, setGuideOpen, startTour } = useGuide();
  const location = useLocation();
  const navigate = useNavigate();

  const currentPageKey = detectPageKey(location.pathname);
  const [activeTab, setActiveTab] = useState(currentPageKey);

  useEffect(() => {
    if (guideOpen) {
      setActiveTab(detectPageKey(location.pathname));
    }
  }, [guideOpen, location.pathname]);

  if (!guideOpen) return null;

  const currentGuide = PAGE_GUIDES.find((g) => g.id === activeTab) || PAGE_GUIDES[0];
  const isViewingCurrentPage = activeTab === currentPageKey;

  const handleStartTour = () => {
    if (isViewingCurrentPage) {
      startTour(currentPageKey);
      return;
    }

    if (currentGuide.route) {
      setGuideOpen(false);
      navigate(currentGuide.route);
      setTimeout(() => startTour(currentGuide.id), 250);
    } else {
      startTour(currentPageKey);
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
                How to Use This Page
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Showing guide for:{" "}
                <span className="font-semibold text-primary-600">{currentGuide.label}</span>
                {isViewingCurrentPage && " (Your Current Page)"}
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
            const isHere = g.id === currentPageKey;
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
                <span>{g.label}</span>
                {isHere && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      active ? "bg-white" : "bg-primary-600"
                    }`}
                    title="Current page"
                  />
                )}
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
          <button
            onClick={handleStartTour}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium transition"
          >
            <FiPlay size={14} />
            {isViewingCurrentPage
              ? `Start ${currentGuide.label} Interactive Tour`
              : currentGuide.route
              ? `Go to ${currentGuide.label} & Start Tour`
              : `Start Current Page Tour`}
          </button>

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
