import { campuses, personalized } from "./siteData";

export const YARD = "dc-the-yard";
export const preferences = [
  ["chinese", "prefChinese", "Chinese Class Trial"],
  ["tutoring", "prefTutoring", "Chinese Class + Tutoring Trial"],
];
export const experiences = [["none","expNone"],["lt1","expUnder1"],["1-2","exp1to2"],["3+","exp3plus"]];
export const options = [
  ...campuses.map(campus => ({ id: campus.id, en: campus.name, zh: campus.zh })),
  ...personalized.flatMap(group => group.items.map(item => ({
    id: item.id, en: (item.id.startsWith("online") ? "Online · " : "In person · ") + item.title,
    zh: (item.id.startsWith("online") ? "线上 · " : "线下 · ") + item.zh,
  }))),
  { id:"unsure", en:"Not sure yet", zh:"暂不确定" },
];

// Preserve both existing API contracts: dated Yard requests and undated interests.
export function trialSubmission(data, program, date, preference, math) {
  if (program !== YARD) {
    return { endpoint: "/trial-interest-email", payload: {
      parentName:data.parentName, email:data.email, phone:data.phone, childName:data.childName,
      age:data.age, program, notes:data.notes,
    }};
  }
  return { endpoint: "/trial-email", payload: {
    type:"free-trial",
    parent:{name:data.parentName, phone:data.phone, email:data.email},
    child:{name:data.childName, age:data.age, experience:data.experience},
    trialPreference:preferences.find(item => item[0] === preference)?.[2] || preferences[0][2],
    mathInterest:math === "yes" ? "Yes" : math === "no" ? "No" : "Not answered",
    trialDate:date,
    trialDateLabel:new Date(date + "T00:00:00").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}),
    notes:data.notes,
  }};
}
