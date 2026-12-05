import { createContext, useContext, useState } from "react";

const TOUR_STORAGE_KEY = "recipehub_tour_completed";

export const detectPageKey = (pathname = "/") => {
  const clean = (pathname || "/").replace(/\/+$/, "") || "/";
  if (clean === "/login") return "login";
  if (clean === "/register") return "register";
  if (clean === "/profile") return "profile";
  if (clean === "/recipes/create") return "create";
  if (/^\/recipes\/[^/]+\/edit$/.test(clean)) return "edit";
  if (/^\/recipes\/[^/]+$/.test(clean)) return "details";
  return "home";
};

const GuideContext = createContext();

export const GuideProvider = ({ children }) => {
  const [guideOpen, setGuideOpen] = useState(false);
  const [tourActive, setTourActive] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [tourPageKey, setTourPageKey] = useState("home");

  const hasCompletedTour = () => {
    try {
      return localStorage.getItem(TOUR_STORAGE_KEY) === "true";
    } catch {
      return true;
    }
  };

  const markTourCompleted = () => {
    try {
      localStorage.setItem(TOUR_STORAGE_KEY, "true");
    } catch {
      // Ignore storage errors
    }
  };

  const startTour = (pageKey = "home") => {
    setGuideOpen(false);
    setTourPageKey(pageKey);
    setTourStep(0);
    setTourActive(true);
  };

  const maybeStartFirstTimeTour = () => {
    if (!hasCompletedTour()) {
      setTourPageKey("home");
      setTourStep(0);
      setTourActive(true);
    }
  };

  const closeTour = () => {
    setTourActive(false);
    markTourCompleted();
  };

  return (
    <GuideContext.Provider
      value={{
        guideOpen,
        setGuideOpen,
        tourActive,
        tourStep,
        tourPageKey,
        setTourStep,
        startTour,
        maybeStartFirstTimeTour,
        closeTour,
      }}
    >
      {children}
    </GuideContext.Provider>
  );
};

export const useGuide = () => useContext(GuideContext);
