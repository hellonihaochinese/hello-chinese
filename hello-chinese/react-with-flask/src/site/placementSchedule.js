// January in Washington, DC is UTC−05:00. Keep the allowed starts in sync
// with services/placement.py. Never parse a family’s local wall clock as ET.
export const placementDays = [
  { date: "2027-01-10", day: 10, times: ["09:00", "10:00", "11:00"] },
  { date: "2027-01-17", day: 17, times: ["09:00", "10:00"] },
];
const labels = {
  "09:00": "9:00–10:00 AM",
  "10:00": "10:00–11:00 AM",
  "11:00": "11:00 AM–12:00 PM",
};
const sessions = placementDays.flatMap(({ date, day, times }) => times.map(slot => ({
  date, day, slot, time: labels[slot], start: Date.parse(date + "T" + slot + ":00-05:00"),
})));

export function upcomingSessions(now = Date.now(), enabled = import.meta.env?.VITE_PLACEMENT_ENABLED) {
  return /^(false|off|no|0)$/i.test(String(enabled).trim()) ? [] : sessions.filter(s => s.start > now);
}

export function selectedSession(params, options) {
  return options.find(s => s.date === params.get("date") && s.slot === params.get("slot"));
}

export function sessionLabel(session, lang, weekday = true) {
  const { day, time } = session;
  return lang === "zh"
    ? `1 月 ${day} 日${weekday ? "（周日）" : ""} · ${time}`
    : `${weekday ? "Sunday, " : ""}Jan ${day} · ${time}`;
}
