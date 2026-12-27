// Placement and Sunday enrollment store the same grade regardless of display language.
export const grades = [
  ["Pre-K", "学前班"], ["Kindergarten", "幼儿园大班"],
  ["Grade 1", "一年级"], ["Grade 2", "二年级"], ["Grade 3", "三年级"],
  ["Grade 4", "四年级"], ["Grade 5", "五年级"], ["Grade 6+", "六年级及以上"],
];

export const validGrade = grade => grades.some(([value]) => grade === value);

export function gradeLabel(grade, lang) {
  const item = grades.find(([value]) => grade === value);
  return item && lang === "zh" ? item[1] : grade;
}
