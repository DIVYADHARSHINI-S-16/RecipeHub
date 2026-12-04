import { useState, useEffect, useRef } from "react";
import {
  FiX,
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiPlay,
  FiPause,
  FiRotateCcw,
  FiCheck,
  FiList,
} from "react-icons/fi";
import { scaleIngredientText } from "../../utils/scaleIngredient";

const extractSuggestedSeconds = (stepText) => {
  if (!stepText) return null;
  const match = stepText.match(/(\d+)\s*(hours?|hrs?|minutes?|mins?|seconds?|secs?)/i);
  if (!match) return null;
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  if (unit.startsWith("h")) return amount * 3600;
  if (unit.startsWith("m")) return amount * 60;
  return amount;
};

const formatTimer = (totalSeconds) => {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

const playChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.15, ctx.currentTime + idx * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.15 + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.15);
      osc.stop(ctx.currentTime + idx * 0.15 + 0.45);
    });
  } catch {
    // Ignore audio context restrictions
  }
};

const CookModeModal = ({ open, onClose, recipe, ratio = 1 }) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [completedSteps, setCompletedSteps] = useState([]);
  const [showIngredients, setShowIngredients] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef(null);

  const steps = recipe?.steps || [];
  const currentStep = steps[stepIndex] || "";
  const suggestedSeconds = extractSuggestedSeconds(currentStep);

  useEffect(() => {
    if (!open) return;
    setStepIndex(0);
    setCompletedSteps([]);
    setTimerRunning(false);
    setTimerSeconds(0);

    const requestWakeLock = async () => {
      try {
        if ("wakeLock" in navigator) {
          wakeLockRef.current = await navigator.wakeLock.request("screen");
          setWakeLockActive(true);
        }
      } catch {
        setWakeLockActive(false);
      }
    };
    requestWakeLock();

    return () => {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
        setWakeLockActive(false);
      }
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setStepIndex((i) => Math.min(steps.length - 1, i + 1));
      if (e.key === "ArrowLeft") setStepIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose, steps.length]);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning]);

  if (!open || !recipe) return null;

  const toggleStepComplete = (idx) => {
    setCompletedSteps((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  const startTimer = (seconds) => {
    setTimerSeconds(seconds);
    setTimerRunning(true);
  };

  const progressPercent = steps.length ? Math.round(((stepIndex + 1) / steps.length) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 bg-gray-950 text-white flex flex-col">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 sm:px-8 py-4 border-b border-gray-800">
        <div>
          <p className="text-xs uppercase tracking-wider text-primary-500 font-semibold">
            Cook Mode {wakeLockActive ? "• Screen Awake" : ""}
          </p>
          <h2 className="text-lg sm:text-xl font-bold truncate max-w-md">{recipe.title}</h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowIngredients((p) => !p)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-sm font-medium transition"
          >
            <FiList size={16} />
            <span className="hidden sm:inline">Ingredients</span>
          </button>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition"
            aria-label="Exit cook mode"
          >
            <FiX size={20} />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-gray-800 h-1.5">
        <div
          className="bg-primary-500 h-1.5 transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Body */}
      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex flex-col justify-between p-6 sm:p-10 max-w-4xl mx-auto w-full overflow-y-auto">
          <div className="my-auto py-4">
            <div className="flex items-center justify-between mb-6">
              <span className="inline-flex items-center gap-2 text-sm font-semibold px-3.5 py-1.5 rounded-full bg-primary-600/20 text-primary-400">
                Step {stepIndex + 1} of {steps.length}
              </span>
              <button
                onClick={() => toggleStepComplete(stepIndex)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                  completedSteps.includes(stepIndex)
                    ? "bg-green-600 border-green-600 text-white"
                    : "border-gray-700 text-gray-300 hover:border-gray-500"
                }`}
              >
                <FiCheck size={14} />
                {completedSteps.includes(stepIndex) ? "Completed" : "Mark Done"}
              </button>
            </div>

            <p className="text-2xl sm:text-3xl md:text-4xl font-medium leading-snug text-gray-100">
              {currentStep}
            </p>

            {/* Kitchen Timer Controls */}
            <div className="mt-8 p-4 rounded-2xl bg-gray-900 border border-gray-800 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <FiClock className="text-primary-500" size={22} />
                <div>
                  <p className="text-xs text-gray-400">Kitchen Timer</p>
                  <p className="text-2xl font-mono font-bold text-white">
                    {formatTimer(timerSeconds)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {suggestedSeconds && (
                  <button
                    onClick={() => startTimer(suggestedSeconds)}
                    className="px-3 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold transition"
                  >
                    Start {Math.round(suggestedSeconds / 60) || 1}m Step Timer
                  </button>
                )}
                <button
                  onClick={() => startTimer((timerSeconds || 0) + 60)}
                  className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-medium transition"
                >
                  +1m
                </button>
                <button
                  onClick={() => startTimer((timerSeconds || 0) + 300)}
                  className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-medium transition"
                >
                  +5m
                </button>
                {timerSeconds > 0 && (
                  <>
                    <button
                      onClick={() => setTimerRunning((r) => !r)}
                      className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-white transition"
                      aria-label={timerRunning ? "Pause timer" : "Resume timer"}
                    >
                      {timerRunning ? <FiPause size={16} /> : <FiPlay size={16} />}
                    </button>
                    <button
                      onClick={() => {
                        setTimerRunning(false);
                        setTimerSeconds(0);
                      }}
                      className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white transition"
                      aria-label="Reset timer"
                    >
                      <FiRotateCcw size={16} />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Step Navigation */}
          <div className="flex items-center justify-between pt-6 border-t border-gray-800">
            <button
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              disabled={stepIndex === 0}
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gray-800 hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition"
            >
              <FiChevronLeft /> Previous
            </button>

            <div className="hidden sm:flex items-center gap-1.5">
              {steps.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setStepIndex(idx)}
                  className={`w-2.5 h-2.5 rounded-full transition ${
                    idx === stepIndex
                      ? "bg-primary-500 w-6"
                      : completedSteps.includes(idx)
                      ? "bg-green-500"
                      : "bg-gray-700"
                  }`}
                  aria-label={`Go to step ${idx + 1}`}
                />
              ))}
            </div>

            {stepIndex < steps.length - 1 ? (
              <button
                onClick={() => setStepIndex((i) => Math.min(steps.length - 1, i + 1))}
                className="flex items-center gap-2 px-5 py-3 rounded-xl bg-primary-600 hover:bg-primary-700 font-medium transition"
              >
                Next <FiChevronRight />
              </button>
            ) : (
              <button
                onClick={onClose}
                className="flex items-center gap-2 px-5 py-3 rounded-xl bg-green-600 hover:bg-green-700 font-medium transition"
              >
                <FiCheck /> Finish Cooking
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Ingredients Panel */}
        {showIngredients && (
          <aside className="fixed inset-y-0 right-0 top-[73px] z-20 w-72 sm:static sm:z-auto sm:w-80 border-l border-gray-800 bg-gray-900 p-5 overflow-y-auto shadow-2xl sm:shadow-none">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base">Ingredients</h3>
              <button
                onClick={() => setShowIngredients(false)}
                className="sm:hidden text-gray-400 hover:text-white p-1"
                aria-label="Close ingredients"
              >
                <FiX size={18} />
              </button>
            </div>
            <ul className="space-y-2.5 text-sm text-gray-300">
              {recipe.ingredients.map((ing, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-primary-500 mt-1">•</span>
                  <span>{scaleIngredientText(ing, ratio)}</span>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
    </div>
  );
};

export default CookModeModal;
