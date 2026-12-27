import { FESTIVAL_DATE } from "../data/enrollment";

export { festivalOpen as celebrationOpen } from "../data/enrollment";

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
