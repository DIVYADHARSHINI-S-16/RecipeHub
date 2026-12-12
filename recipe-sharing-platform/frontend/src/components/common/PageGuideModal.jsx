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
import useAuth from "../../hooks/useAuth";

const PAGE_GUIDES = [
  {
    id: "home",
    label: "Home",
    route: "/",
    requiresAuth: true,
    icon: FiSearch,
    title: "Home — Discover & Match Recipes",
    summary: "Browse the 80-recipe catalog, combine search + filters, and match ingredients from your pantry.",
    steps: [
      {
        title: "Search & Filter Bar",
        detail: "Search by dish name, ingredient, or tag, and narrow results by Easy/Medium/Hard difficulty, max cooking time, sort order, or category.",
      },
      {
        title: "What's in My Fridge?",
        detail: "Tap the Fridge button next to search, select staples you already own, and rank recipes by match percentage.",
      },
      {
        title: "Quick Actions on Cards",
        detail: "Click the heart corner button to bookmark a recipe, or click anywhere on the card to open its full instructions.",
      },
    ],
  },
  {
    id: "details",
    label: "Recipe Details",
    route: null,
    requiresAuth: true,
    icon: FiBookOpen,
    title: "Recipe Details — Scale, Cook & Review",
    summary: "Customize portion sizes, start hands-free Cook Mode, build a grocery list, and rate dishes.",
    steps: [
      {
        title: "Servings Scaler & Shopping List",
        detail: "Use '-' and '+' to resize ingredient quantities, then click 'Add to Shopping List' to save those exact amounts to your Shopping Bag.",
      },
      {
        title: "Hands-Free Cook Mode",
        detail: "Click 'Cook Mode' for large step-by-step cards, Screen Wake Lock, arrow-key navigation, and one-click step timers.",
      },
      {
        title: "Nutrition, Print & Community Reviews",
        detail: "Check the estimated Calories, Protein, Carbs, and Fat per serving, click 'Print' for a paper-friendly copy, or scroll down to rate and review.",
      },
    ],
  },
  {
    id: "create",
    label: "Create Recipe",
    route: "/recipes/create",
    requiresAuth: true,
    icon: FiPlusCircle,
    title: "Create Recipe — Publish a New Dish",
    summary: "Share a recipe with a cover photo, difficulty badge, tags, ingredients, and numbered steps.",
    steps: [
      {
        title: "Cover Photo Upload",
        detail: "Drag and drop a JPG, PNG, or WEBP image (up to 5MB) to upload it to Cloudinary.",
      },
      {
        title: "Metadata & Tags",
        detail: "Pick category, Easy/Medium/Hard level, hours + minutes, servings, and optional tags like 'High Protein' or 'One-Pot'.",
      },
      {
        title: "Quantities & Step Durations",
        detail: "Begin ingredients with numbers (e.g. '1 1/2 cups flour') for scaling, and include times in steps (e.g. '12 minutes') to enable auto-timers.",
      },
    ],
  },
  {
    id: "edit",
    label: "Edit Recipe",
    route: null,
    requiresAuth: true,
    icon: FiEdit3,
    title: "Edit Recipe — Revise Your Dish",
    summary: "Only the recipe author can open this page to refine ingredients, swap photos, or adjust timings.",
    steps: [
      {
        title: "Swap or Keep Cover Photo",
        detail: "Hover over your existing recipe image and click 'Remove Image' if you want to upload a replacement.",
      },
      {
        title: "Save Updates",
        detail: "Modify any field, add or delete ingredient/step rows, and click 'Save Changes' to update the recipe immediately.",
      },
    ],
  },
  {
    id: "profile",
    label: "Profile",
    route: "/profile",
    requiresAuth: true,
    icon: FiUser,
    title: "Profile — Manage Account & Collections",
    summary: "Update your personal bio, change your password, and switch between authored and saved recipes.",
    steps: [
      {
        title: "Account Settings",
        detail: "Use 'Edit Profile' to change your display name or bio (up to 200 chars), or 'Password' to update your login credentials.",
      },
      {
        title: "My Recipes vs. Saved Recipes",
        detail: "Toggle between the two tabs below your card to edit/delete recipes you posted or view recipes you hearted.",
      },
    ],
  },
  {
    id: "login",
    label: "Login",
    route: "/login",
    requiresAuth: false,
    icon: FiLogIn,
    title: "Login — Access Your Kitchen",
    summary: "Sign in to view all 80+ recipes, bookmark favorites, leave reviews, and publish dishes.",
    steps: [
      {
        title: "Email & Password",
        detail: "Enter your registered email and password. Click the eye icon on the right side of the password box to reveal or hide characters.",
      },
      {
        title: "New Chef? Switch to Sign Up",
        detail: "Use the 'Sign Up' link under the form if you haven't created a RecipeHub account yet.",
      },
    ],
  },
  {
    id: "register",
    label: "Sign Up",
    route: "/register",
    requiresAuth: false,
    icon: FiUserPlus,
    title: "Sign Up — Join RecipeHub",
    summary: "Create a personal chef account in seconds to unlock browsing, saving, and publishing.",
    steps: [
      {
        title: "Display Name & Email",
        detail: "Provide a display name (minimum 2 characters) that appears on recipes you publish and a valid email address.",
      },
      {
        title: "Password Confirmation",
        detail: "Create a password (at least 6 characters) and enter the exact same password in 'Confirm Password' before submitting.",
      },
    ],
  },
];

const PageGuideModal = () => {
  const { guideOpen, setGuideOpen, startTour } = useGuide();
  const { isAuthenticated } = useAuth();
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

  const selectedGuide = PAGE_GUIDES.find((g) => g.id === activeTab) || PAGE_GUIDES[0];
  const isViewingCurrentPage = activeTab === currentPageKey;
  const canLaunchSelectedTour =
    isViewingCurrentPage ||
    (Boolean(selectedGuide.route) && (!selectedGuide.requiresAuth || isAuthenticated));

  const handleStartTour = () => {
    if (isViewingCurrentPage) {
      startTour(currentPageKey);
      return;
    }

    if (selectedGuide.route && (!selectedGuide.requiresAuth || isAuthenticated)) {
      setGuideOpen(false);
      navigate(selectedGuide.route);
      setTimeout(() => startTour(selectedGuide.id), 250);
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
                Viewing guide for{" "}
                <span className="font-semibold text-primary-600">{selectedGuide.label}</span>
                {isViewingCurrentPage && " • Current Page"}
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

        {/* Page Switcher Tabs (wrapped so all pages stay visible) */}
        <div className="flex flex-wrap items-center gap-1.5 px-6 py-3 bg-gray-50 dark:bg-gray-800/60 border-b border-gray-100 dark:border-gray-800">
          {PAGE_GUIDES.map((g) => {
            const Icon = g.icon;
            const active = g.id === activeTab;
            const isHere = g.id === currentPageKey;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setActiveTab(g.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
                  active
                    ? "bg-primary-600 text-white shadow-sm"
                    : "text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-gray-700"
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
              {selectedGuide.title}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {selectedGuide.summary}
            </p>
          </div>

          <div className="space-y-3">
            {selectedGuide.steps.map((step) => (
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
          {canLaunchSelectedTour ? (
            <button
              type="button"
              onClick={handleStartTour}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium transition"
            >
              <FiPlay size={14} />
              {isViewingCurrentPage
                ? `Start ${selectedGuide.label} Interactive Tour`
                : `Go to ${selectedGuide.label} & Start Tour`}
            </button>
          ) : (
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {!isAuthenticated && selectedGuide.requiresAuth
                ? `Sign in to launch the ${selectedGuide.label} interactive tour.`
                : `Open a recipe first to run the ${selectedGuide.label} interactive tour.`}
            </span>
          )}

          <button
            type="button"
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
