/**
 * Formats a total-minutes cooking time into a friendly "1 hr 30 min" style string.
 * Falls back gracefully for hour-only or minute-only durations.
 */
export const formatCookingTime = (totalMinutes) => {
  const minutesNum = Number(totalMinutes) || 0;
  const hours = Math.floor(minutesNum / 60);
  const minutes = minutesNum % 60;

  if (hours > 0 && minutes > 0) return `${hours} hr ${minutes} min`;
  if (hours > 0) return `${hours} hr`;
  return `${minutes} min`;
};

/** Splits total minutes into { hours, minutes } for populating the picker inputs. */
export const splitCookingTime = (totalMinutes) => {
  const minutesNum = Number(totalMinutes) || 0;
  return {
    hours: Math.floor(minutesNum / 60),
    minutes: minutesNum % 60,
  };
};

/** Combines separate hours/minutes fields back into total minutes for the API payload. */
export const combineCookingTime = (hours, minutes) => {
  const h = Number(hours) || 0;
  const m = Number(minutes) || 0;
  return h * 60 + m;
};