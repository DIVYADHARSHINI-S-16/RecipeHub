import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { FiX, FiChevronLeft, FiChevronRight, FiCheck } from "react-icons/fi";
import { useGuide, detectPageKey } from "../../context/GuideContext";

const TOUR_BY_PAGE = {
  home: [
    {
      selector: '[data-tour="search-filters"]',
      title: "Search, Filter & Sort",
      body: "Search by dish name, ingredient, or tag—and narrow results by Easy/Medium/Hard difficulty, cooking time, or top rating.",
    },
    {
      selector: '[data-tour="fridge-matcher"]',
      title: "What's in My Fridge?",
      body: "Pick ingredients you already have in your kitchen to discover recipes ranked by match % and add missing items straight to your Shopping List.",
    },
    {
      selector: '[data-tour="first-recipe-card"]',
      title: "Save Favorites & Open Recipes",
      body: "Tap the heart icon on any card to bookmark it, or click a recipe to scale servings, leave reviews, and launch Cook Mode.",
    },
    {
      selector: '[data-tour="shopping-list"]',
      title: "Smart Shopping List",
      body: "Open your grocery checklist anytime from the navbar to check off items or copy your list to WhatsApp/Notes.",
    },
    {
      selector: '[data-tour="guide-button"]',
      title: "Page-by-Page Guide",
      body: "Click Guide in the navbar on any page whenever you want instructions specific to that screen.",
    },
  ],
  details: [
    {
      selector: '[data-tour="details-actions"]',
      title: "Cook Mode, Save & Print",
      body: "Launch full-screen Cook Mode with step timers, bookmark this recipe to your favorites, or print a clean copy.",
    },
    {
      selector: '[data-tour="details-servings"]',
      title: "Dynamic Servings Scaler",
      body: "Click '-' or '+' to adjust serving count—every ingredient quantity and fraction updates automatically.",
    },
    {
      selector: '[data-tour="details-shopping"]',
      title: "Send to Shopping List",
      body: "Add all scaled ingredients directly into your Shopping List drawer in one click.",
    },
    {
      selector: '[data-tour="details-reviews"]',
      title: "Star Ratings & Reviews",
      body: "Read what other cooks think or leave your own 1–5 star rating and comment.",
    },
  ],
  create: [
    {
      selector: '[data-tour="form-image"]',
      title: "Upload a Dish Photo",
      body: "Click or drag-and-drop a JPG, PNG, or WEBP photo (up to 5MB) to showcase your recipe.",
    },
    {
      selector: '[data-tour="form-meta"]',
      title: "Category, Difficulty & Time",
      body: "Choose a category, Easy/Medium/Hard difficulty, cooking duration, and base servings.",
    },
    {
      selector: '[data-tour="form-tags"]',
      title: "Add Dietary & Style Tags",
      body: "Tap suggested tags or type custom tags so others can discover your recipe easily.",
    },
    {
      selector: '[data-tour="form-ingredients"]',
      title: "Ingredients & Step Timers",
      body: "Lead ingredients with numbers (e.g. '2 cups flour') for auto-scaling, and include times in steps for Cook Mode timers.",
    },
  ],
  edit: [
    {
      selector: '[data-tour="form-image"]',
      title: "Update Recipe Photo",
      body: "Hover over the current photo to remove it and upload a new one, or keep it as-is.",
    },
    {
      selector: '[data-tour="form-meta"]',
      title: "Edit Category, Difficulty & Time",
      body: "Adjust cooking duration, servings, or difficulty level anytime.",
    },
    {
      selector: '[data-tour="form-ingredients"]',
      title: "Refine Ingredients & Steps",
      body: "Add, edit, or remove ingredients and steps, then click Save Changes.",
    },
  ],
  profile: [
    {
      selector: '[data-tour="profile-actions"]',
      title: "Edit Profile & Password",
      body: "Update your display name and bio, or change your account password anytime.",
    },
    {
      selector: '[data-tour="profile-tabs"]',
      title: "My Recipes & Saved Recipes",
      body: "Switch between recipes you published and recipes you hearted across RecipeHub.",
    },
  ],
  login: [
    {
      selector: '[data-tour="login-email"]',
      title: "1. Enter Your Email",
      body: "Type the email address you registered with to unlock RecipeHub's 80+ recipes.",
    },
    {
      selector: '[data-tour="login-password"]',
      title: "2. Enter Password",
      body: "Type your password—click the eye icon on the right if you want to double-check it.",
    },
    {
      selector: '[data-tour="login-signup"]',
      title: "3. New Here? Sign Up",
      body: "Don't have an account yet? Click Sign Up to create one in seconds.",
    },
  ],
  register: [
    {
      selector: '[data-tour="register-name"]',
      title: "1. Your Chef Name & Email",
      body: "Enter your display name (2+ characters) and a valid email address.",
    },
    {
      selector: '[data-tour="register-passwords"]',
      title: "2. Set a Secure Password",
      body: "Choose a password with at least 6 characters and confirm it below.",
    },
    {
      selector: '[data-tour="register-login"]',
      title: "3. Already Have an Account?",
      body: "If you already registered earlier, click Login to sign straight in.",
    },
  ],
};

const OnboardingTour = () => {
  const { tourActive, tourStep, tourPageKey, setTourStep, closeTour } = useGuide();
  const location = useLocation();
  const [rect, setRect] = useState(null);

  const activePageKey = detectPageKey(location.pathname);
  const steps = TOUR_BY_PAGE[tourPageKey] || TOUR_BY_PAGE[activePageKey] || TOUR_BY_PAGE.home;
  const current = steps[tourStep];

  useEffect(() => {
    if (!tourActive || activePageKey !== tourPageKey) {
      setRect(null);
      return;
    }

    const measureTarget = () => {
      const candidates = Array.from(document.querySelectorAll(current?.selector || ""));
      const el = candidates.find((node) => node.offsetParent !== null) || candidates[0];
      if (!el || el.offsetParent === null) {
        setRect(null);
        return null;
      }
      const r = el.getBoundingClientRect();
      setRect({
        top: r.top,
        left: r.left,
        width: r.width,
        height: r.height,
      });
      return el;
    };

    const el = measureTarget();
    if (el) {
      el.scrollIntoView({ behavior: "auto", block: "center" });
    }

    const raf = requestAnimationFrame(measureTarget);
    const t1 = setTimeout(measureTarget, 80);
    window.addEventListener("resize", measureTarget);
    window.addEventListener("scroll", measureTarget, true);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      window.removeEventListener("resize", measureTarget);
      window.removeEventListener("scroll", measureTarget, true);
    };
  }, [tourActive, tourStep, tourPageKey, activePageKey, current?.selector]);

  if (!tourActive || activePageKey !== tourPageKey || !current) return null;

  const isLast = tourStep === steps.length - 1;
  const targetNearBottom = rect && rect.top + rect.height > window.innerHeight * 0.58;

  return (
    <div className="print:hidden fixed inset-0 z-50 pointer-events-auto">
      {/* Click-outside scrim */}
      <div
        className={`absolute inset-0 ${rect ? "bg-transparent" : "bg-black/60"}`}
        onClick={closeTour}
      />

      {/* Spotlight highlight ring (instant snap so step transitions stay crisp) */}
      {rect && (
        <div
          className="fixed rounded-xl ring-4 ring-primary-500 bg-transparent pointer-events-none"
          style={{
            top: Math.max(4, rect.top - 4),
            left: Math.max(4, rect.left - 4),
            width: Math.min(window.innerWidth - 8, rect.width + 8),
            height: Math.min(window.innerHeight - 8, rect.height + 8),
            boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.58)",
          }}
        />
      )}

      {/* Floating Tour Card */}
      <div
        className={`fixed left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 p-5 z-10 ${
          targetNearBottom ? "top-20" : "bottom-5"
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-primary-600">
            Tour • Step {tourStep + 1} of {steps.length}
          </span>
          <button
            type="button"
            onClick={closeTour}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1"
            aria-label="Skip tour"
          >
            <FiX size={16} />
          </button>
        </div>

        <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">{current.title}</h3>
        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1.5 leading-relaxed">
          {current.body}
        </p>

        <div className="flex items-center justify-between mt-5">
          <button
            type="button"
            onClick={closeTour}
            className="text-xs font-medium text-gray-500 hover:text-gray-700 dark:text-gray-400"
          >
            Skip Tour
          </button>

          <div className="flex items-center gap-1.5">
            {steps.map((s, idx) => (
              <button
                key={s.title}
                type="button"
                onClick={() => setTourStep(idx)}
                aria-label={`Go to tour step ${idx + 1}`}
                className={`h-2 rounded-full transition-all ${
                  idx === tourStep ? "w-5 bg-primary-600" : "w-2 bg-gray-300 dark:bg-gray-600"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {tourStep > 0 && (
              <button
                type="button"
                onClick={() => setTourStep((s) => Math.max(0, s - 1))}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 text-xs font-medium text-gray-700 dark:text-gray-200"
              >
                <FiChevronLeft size={14} /> Back
              </button>
            )}

            {!isLast ? (
              <button
                type="button"
                onClick={() => setTourStep((s) => Math.min(steps.length - 1, s + 1))}
                className="flex items-center gap-1 px-4 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-medium transition"
              >
                Next <FiChevronRight size={14} />
              </button>
            ) : (
              <button
                type="button"
                onClick={closeTour}
                className="flex items-center gap-1 px-4 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white text-xs font-medium transition"
              >
                <FiCheck size={14} /> Finish
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OnboardingTour;
