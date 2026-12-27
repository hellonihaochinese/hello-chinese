import { useSyncExternalStore } from "react";
import { schoolDate, sundayEnrollmentOpen } from "./enrollment";

// Eastern midnight is always on a UTC hour, including across daylight saving.
// A stable ISO snapshot avoids re-rendering until the actual school day changes.
function subscribe(refresh) {
  const nextHour = () => setTimeout(tick, 3600000 - Date.now() % 3600000);
  let timer = nextHour();
  function tick() {
    refresh();
    timer = nextHour();
  }
  window.addEventListener("focus", refresh);
  window.addEventListener("pageshow", refresh);
  document.addEventListener("visibilitychange", refresh);
  return () => {
    clearTimeout(timer);
    window.removeEventListener("focus", refresh);
    window.removeEventListener("pageshow", refresh);
    document.removeEventListener("visibilitychange", refresh);
  };
}

export function useSchoolDay() {
  return useSyncExternalStore(subscribe, schoolDate, schoolDate);
}

export function useSundayEnrollmentOpen() {
  return sundayEnrollmentOpen(useSchoolDay());
}
