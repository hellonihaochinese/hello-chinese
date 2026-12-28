import { discoveryFields } from "../data/discovery";
import { validGrade } from "../data/grades";
import { campuses, personalized } from "./siteData";

export const YARD = "dc-the-yard";
export const experiences = [["none","expNone"],["lt1","expUnder1"],["1-2","exp1to2"],["3+","exp3plus"]];
export const options = [
  ...campuses.map(campus => ({ id: campus.id, en: campus.name, zh: campus.zh })),
  ...personalized.flatMap(group => group.items.map(item => ({
    id: item.id, en: (item.id.startsWith("online") ? "Online · " : "In person · ") + item.title,
    zh: (item.id.startsWith("online") ? "线上 · " : "线下 · ") + item.zh,
  }))),
  { id:"unsure", en:"Not sure yet", zh:"暂不确定" },
];

function answer(value) {
  if (value !== "yes" && value !== "no") throw new TypeError("Choose Yes or No.");
  return value === "yes";
}

export function trialSubmission(data, program, date) {
  const fields = discoveryFields(data.discovery);
  if (program !== YARD) {
    return { endpoint: "/trial-interest-email", payload: {
      ...fields,
      parentName:data.parentName, email:data.email, phone:data.phone, childName:data.childName,
      ...(program === "silver-spring" ? {ageMonths:Number(data.ageMonths)} : {age:data.age}),
      program, notes:data.notes,
    }};
  }
  if (!validGrade(data.grade)) throw new TypeError("Choose a grade.");
  const mathInterest = answer(data.math);
  return { endpoint: "/trial-email", payload: {
    ...fields,
    type:"free-trial",
    parent:{name:data.parentName, phone:data.phone, email:data.email},
    child:{name:data.childName, age:data.age, grade:data.grade, experience:data.experience},
    trialPreference:"Chinese Class Trial",
    chinesePlacementConsent:answer(data.chinesePlacementConsent),
    mathInterest:mathInterest ? "Yes" : "No",
    ...(mathInterest && {mathPlacementConsent:answer(data.mathPlacementConsent)}),
    trialDate:date,
    trialDateLabel:new Date(date + "T00:00:00").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}),
    notes:data.notes,
  }};
}
