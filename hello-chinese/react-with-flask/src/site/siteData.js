import { LEVELS } from "../data/enrollment";

export const campuses = [
  { id: "dc-the-yard", name: "DC East Market (The Yard)", zh: "DC East Market (The Yard)", flagship: true },
  { id: "georgetown", name: "Georgetown", zh: "Georgetown" },
  { id: "silver-spring", name: "Silver Spring", zh: "Silver Spring" },
  { id: "rockville", name: "Rockville", zh: "Rockville" },
];
// Display schedule and age groups from the same enrollment configuration used
// by the existing plan and registration pages. Avoid a second set of times.
const descriptions = [
  { key: "step-in", description: "Build confidence through language play, stories, conversation, and foundational Chinese.", zh: "通过游戏、故事与口语互动建立中文学习基础。" },
  { key: "step-up", description: "Develop reading, speaking, writing and comprehension as language skills grow.", zh: "逐步提升听说读写与语言理解能力。" },
  { key: "step-beyond", description: "Extend language skills through richer texts, expression and meaningful cultural learning.", zh: "通过更丰富的阅读、表达与文化体验深化中文能力。" },
  { key: "math", nameZh: "数学拓展", description: "Concept-first math learning.", zh: "注重数学概念理解。" },
];
function formatTimeRange(range) {
  const [start, end] = range.split("–");
  const format = (time) => {
    const [hour, minute] = time.split(":").map(Number);
    return { time: `${hour % 12 || 12}:${String(minute).padStart(2,"0")}`, period: hour < 12 ? "AM" : "PM" };
  };
  const from = format(start), to = format(end);
  return from.period === to.period ? `${from.time}–${to.time} ${to.period}` : `${from.time} ${from.period}–${to.time} ${to.period}`;
}
export const levels = descriptions.map(({ key, ...extra }) => {
  const level = LEVELS[key];
  return {
    ...extra, name: level.name, ages: level.ages.replace(/^Recommended /, ""),
    agesZh: level.ages.replace(/^Recommended Ages /, "") + " 岁",
    time: formatTimeRange(key === "math" ? level.math : level.chinese),
  };
});
export const personalized = [
  { tag: "ONLINE", tagZh: "线上", title: "Online Classes", zh: "线上课程", items: [
    { symbol: "学", id: "online-group", title: "Group Classes", zh: "中文小组课", detail: "Small-group Chinese, graded by level.", detailZh: "分级中文小组课程。" },
    { symbol: "语", id: "online-private", title: "Private Chinese", zh: "一对一中文", detail: "One-on-one support, wherever you are.", detailZh: "不受地域限制的一对一中文学习。" },
  ]},
  { tag: "IN PERSON", tagZh: "线下", title: "In-Person Private Classes", zh: "线下一对一课程", subtitle: "One-on-one lessons with our teachers.", subtitleZh: "与老师面对面学习。", items: [
    { symbol: "文", id: "in-person-chinese", title: "Private Chinese", zh: "一对一中文", detail: "Personalized lessons with our teachers.", detailZh: "根据孩子的能力与需求定制课程。" },
    { symbol: "数", id: "in-person-math", title: "Private Math", zh: "一对一数学", detail: "Concept-first math, in Chinese or English.", detailZh: "注重概念理解，可使用中文或英文教学。" },
  ]},
];
export const reasons = [
  { title: "Experienced Teachers", zh: "专业教师", detail: "Our lead teachers bring Chinese immersion classroom experience.", detailZh: "我们的主讲教师拥有中文沉浸式课堂教学经验。" },
  { title: "Our Own Curriculum", zh: "自主研发课程", detail: "YCT/HSK-aligned, with original picture books and practice.", detailZh: "结合 YCT/HSK 学习目标，配套原创绘本与练习。" },
  { title: "Support at Home", zh: "家庭学习支持", detail: "Bilingual follow-up emails, YouTube videos, and home practice.", detailZh: "双语课后邮件、YouTube 视频及家庭练习。" },
];
export const faqs = [
  { q: "Can I support my child if I don’t speak Chinese?", qZh: "家长不会中文，也能帮助孩子学习吗？", a: "Yes. Our bilingual follow-up materials and at-home practice help families support learning even if they do not speak Chinese.", aZh: "可以。我们的双语课后资料与家庭练习，帮助不会中文的家长也能陪伴孩子学习。" },
  { q: "Which level is right for my child?", qZh: "我的孩子适合哪个级别？", a: "We consider age, prior experience, and current skills. A free trial helps us get to know your child and recommend a suitable class.", aZh: "我们综合考虑年龄、学习经历与当前水平，通过试听了解孩子并推荐适合的课程。" },
  { q: "Can my child make up a missed class?", qZh: "缺课可以补课吗？", a: "Please contact our team about the arrangements for your program. Availability and policies may differ by class.", aZh: "请联系我们了解所报名课程的具体安排，补课政策可能因课程而异。" },
  { q: "How do we enroll after a free trial?", qZh: "试听后如何报名？", a: "After the trial, our team will discuss a suitable program with your family and share the current enrollment details.", aZh: "试听后，老师会与您沟通适合的课程及最新报名信息。" },
  { q: "Are online classes available?", qZh: "可以参加线上课程吗？", a: "Yes. We offer online small-group Chinese classes and one-on-one Chinese lessons. Private math lessons are offered in person.", aZh: "可以。我们提供线上中文小组课与一对一中文课；数学一对一课程为线下教学。" },
  { q: "Where can I find current tuition and dates?", qZh: "如何了解最新学费与日期？", a: "Current Sunday and personalized program schedules and tuition are available on their enrollment pages. Please contact us for details at other locations.", aZh: "周日及个性化课程的最新课表与学费可在报名页面查看；其他教学点的详细信息请联系我们。" },
];
