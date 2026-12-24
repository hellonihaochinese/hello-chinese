export const grades = [
  ["Pre-K", "学前班"], ["Kindergarten", "幼儿园大班"],
  ["Grade 1", "一年级"], ["Grade 2", "二年级"], ["Grade 3", "三年级"],
  ["Grade 4", "四年级"], ["Grade 5", "五年级"], ["Grade 6+", "六年级及以上"],
];
export const years = [
  ["<1", "Less than 1 year", "不到 1 年"], ["1-2", "1–2 years", "1–2 年"],
  ["3-4", "3–4 years", "3–4 年"], ["5+", "5+ years", "5 年及以上"],
];
export const programs = ["Step-In", "Step-Up", "Step-Beyond"];

function validEmail(email) {
  const [local, domain, extra] = email.split("@");
  if (email.length > 254 || !local || !domain || extra !== undefined) return false;
  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local) || /^\.|\.\.|\.$/.test(local)) return false;
  return domain.includes(".") && domain.split(".").every(part =>
    /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part)
  );
}

const clean = value => typeof value === "string" ? value.trim() : "";
const validText = value => value.length > 0 && value.length <= 100 && !/[\p{Cc}]/u.test(value);
const validGrade = grade => grades.some(([value]) => grade === value);

// Keep previously entered answers in the form, but only send the visible branch.
export function placementPayload(v) {
  const data = {
    parentName: clean(v.parentName), email: clean(v.email), childName: clean(v.childName),
    age: Number(v.age), familyType: v.familyType, math: v.math,
  };
  if (v.familyType === "new") {
    data.school = clean(v.school);
    data.grade = v.grade;
    data.studiedChinese = v.studiedChinese;
    if (v.studiedChinese === true) data.chineseYears = v.chineseYears;
  } else if (v.familyType === "returning") {
    data.program = v.program;
  }
  if (v.math === true) data.mathGrade = v.mathGrade;
  return data;
}

export function placementErrors(values, language) {
  const c = (en, zh) => language === "zh" ? zh : en;
  const v = placementPayload(values);
  const errors = {};
  const choose = c("Please choose an option.", "请选择一项。");
  const grade = c("Please select your child's grade.", "请选择孩子目前的年级。");
  if (!validText(v.parentName)) errors.parentName = c("Please enter your name.", "请填写家长姓名。");
  if (!validEmail(v.email)) errors.email = c("Please enter a valid email address.", "请填写有效的邮箱地址。");
  if (!validText(v.childName)) errors.childName = c("Please enter your child's name.", "请填写孩子的姓名。");
  if (!Number.isFinite(v.age) || v.age < 2 || v.age > 13) {
    errors.age = c("Please enter an age between 2 and 13.", "请填写孩子的年龄，范围为 2 至 13 岁。");
  }
  if (v.familyType === "new") {
    if (!validText(v.school)) errors.school = c("Please enter your child's school.", "请填写孩子目前就读的学校。");
    if (!validGrade(v.grade)) errors.grade = grade;
    if (typeof v.studiedChinese !== "boolean") errors.studiedChinese = choose;
    if (v.studiedChinese === true && !years.some(([key]) => key === v.chineseYears)) errors.chineseYears = choose;
  } else if (v.familyType === "returning") {
    if (!programs.includes(v.program)) errors.program = c("Please select your child's program.", "请选择孩子正在上的课程。");
  } else {
    errors.familyType = choose;
  }
  if (typeof v.math !== "boolean") errors.math = choose;
  if (v.math === true && !validGrade(v.mathGrade)) errors.mathGrade = grade;
  return errors;
}
