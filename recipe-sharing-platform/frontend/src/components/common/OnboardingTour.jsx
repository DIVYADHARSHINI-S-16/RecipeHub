import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { FiX, FiChevronLeft, FiChevronRight, FiCheck } from "react-icons/fi";
import { useGuide } from "../../context/GuideContext";

const TOUR_STEPS = [
  {
    selector: '[data-tour="search-filters"]',
    title: "Search, Filter & Sort",
    body: "Search by dish name, ingredient, or tag—and narrow results by category, Easy/Medium/Hard difficulty, cooking time, or top rating.",
  },
  {
    selector: '[data-tour="fridge-matcher"]',
    title: "What's in My Fridge?",
    body: "Pick ingredients you already have in your kitchen to discover recipes ranked by match % and add missing items straight to your Shopping List.",
  },
  {
    selector: '[data-tour="recipe-grid"]',
    title: "Save Favorites & Open Cook Mode",
    body: "Tap the heart icon on any card to bookmark it, or click a recipe to scale servings, leave reviews, and start hands-free Cook Mode.",
  },
  {
    selector: '[data-tour="shopping-list"]',
    title: "Smart Shopping List",
    body: "Open your grocery checklist anytime from the navbar to check off items or copy your list to WhatsApp/Notes.",
  },
  {
    selector: '[data-tour="guide-button"]',
    title: "Page-by-Page Help Anytime",
    body: "Click the '?' Guide button on any page whenever you want a quick walkthrough of that page's controls.",
  },
];

const OnboardingTour = () => {
  const { tourActive, tourStep, setTourStep, closeTour } = useGuide();
  const location = useLocation();
  const [rect, setRect] = useState(null);

  const current = TOUR_STEPS[tourStep];

  useEffect(() => {
    if (!tourActive || location.pathname !== "/") {
      setRect(null);
      return;
    }

    const updateTargetRect = () => {
      const candidates = Array.from(document.querySelectorAll(current?.selector || ""));
      const el = candidates.find((node) => node.offsetParent !== null) || candidates[0];
      if (!el || el.offsetParent === null) {
        setRect(null);
        return;
      }
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      const r = el.getBoundingClientRect();
      setRect({
        top: r.top,
        left: r.left,
        width: r.width,
        height: r.height,
      });
    };

    const timer = setTimeout(updateTargetRect, 120);
    window.addEventListener("resize", updateTargetRect);
    window.addEventListener("scroll", updateTargetRect, true);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", updateTargetRect);
      window.removeEventListener("scroll", updateTargetRect, true);
    };
  }, [tourActive, tourStep, current?.selector, location.pathname]);

  if (!tourActive || location.pathname !== "/" || !current) return null;

  const isLast = tourStep === TOUR_STEPS.length - 1;

  return (
    <div className="print:hidden fixed inset-0 z-50 pointer-events-auto">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/55" onClick={closeTour} />

      {/* Spotlight highlight box */}
      {rect && (
        <div
          className="fixed rounded-xl ring-4 ring-primary-500 bg-transparent pointer-events-none transition-all duration-200"
          style={{
            top: Math.max(4, rect.top - 4),
            left: Math.max(4, rect.left - 4),
            width: Math.min(window.innerWidth - 8, rect.width + 8),
            height: rect.height + 8,
            boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.45)",
          }}
        />
      )}

      {/* Floating Tour Card */}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 p-5 z-10">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-primary-600">
            Tour • Step {tourStep + 1} of {TOUR_STEPS.length}
          </span>
          <button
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
            onClick={closeTour}
            className="text-xs font-medium text-gray-500 hover:text-gray-700 dark:text-gray-400"
          >
            Skip Tour
          </button>

          <div className="flex items-center gap-2">
            {tourStep > 0 && (
              <button
                onClick={() => setTourStep((s) => Math.max(0, s - 1))}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 text-xs font-medium text-gray-700 dark:text-gray-200"
              >
                <FiChevronLeft size={14} /> Back
              </button>
            )}

            {!isLast ? (
              <button
                onClick={() => setTourStep((s) => Math.min(TOUR_STEPS.length - 1, s + 1))}
                className="flex items-center gap-1 px-4 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-medium transition"
              >
                Next <FiChevronRight size={14} />
              </button>
            ) : (
              <button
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
