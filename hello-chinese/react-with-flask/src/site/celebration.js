import { FESTIVAL_DATE } from "../data/enrollment";

// Match the server's event date even if a family visits from another time zone.
export function celebrationOpen(now = new Date()) {
  const eastern = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
  });
  return eastern.format(now) <= FESTIVAL_DATE;
}

export function familyRegistration(data, language) {
  const field = name => data.get(name).trim();
  return {
    eventDate: FESTIVAL_DATE, language,
    parent: { name: field("parentName"), email: field("email"), phone: field("phone") },
    adults: Number(field("adults")),
    enrolled: field("enrolled") === "yes",
    children: Array.from({ length: Number(field("childCount")) }, (_, i) => ({
      name: field("name-" + i), grade: field("grade-" + i), age: Number(field("age-" + i)),
    })),
  };
}
