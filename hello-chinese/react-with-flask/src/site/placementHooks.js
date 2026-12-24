import { useEffect, useState } from "react";
import { useLanguage } from "../i18n/LanguageContext";
import { upcomingSessions } from "./placementSchedule";

export const usePlacementCopy = () => {
  const { lang } = useLanguage();
  return (en, zh) => lang === "zh" ? zh : en;
};

export function useSessions() {
  const [sessions, setSessions] = useState(() => upcomingSessions());
  const boundary = sessions[0]?.start;
  useEffect(() => {
    if (!boundary) return;
    const refresh = () => setSessions(upcomingSessions());
    // Browser timers only accept delays up to about 24 days.
    const timer = setTimeout(refresh, Math.max(0, Math.min(boundary - Date.now(), 2147483647)));
    window.addEventListener("focus", refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [sessions, boundary]);
  return sessions;
}
