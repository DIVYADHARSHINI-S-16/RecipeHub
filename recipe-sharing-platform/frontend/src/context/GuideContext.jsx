import { createContext, useContext, useState } from "react";

const TOUR_STORAGE_KEY = "recipehub_tour_completed";

const GuideContext = createContext();

export const GuideProvider = ({ children }) => {
  const [guideOpen, setGuideOpen] = useState(false);
  const [tourActive, setTourActive] = useState(false);
  const [tourStep, setTourStep] = useState(0);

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

  const startTour = () => {
    setGuideOpen(false);
    setTourStep(0);
    setTourActive(true);
  };

  const maybeStartFirstTimeTour = () => {
    if (!hasCompletedTour()) {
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
