import { LEVELS } from "../data/enrollment";

export const campuses = [
  { id: "dc-the-yard", name: "The Yard", zh: "The Yard 旗舰教学点", flagship: true, place: "Washington, DC", placeZh: "华盛顿特区", image: "hc-campus-yard.webp", imageAlt: "The Yard building at Eastern Market", imageAltZh: "Eastern Market 的 The Yard 教学楼" },
  { id: "georgetown", name: "Georgetown", zh: "Georgetown", place: "Georgetown Neighborhood Library, Washington, DC", placeZh: "Georgetown 社区图书馆，华盛顿特区", image: "hc-campus-georgetown.webp", imageAlt: "Georgetown Neighborhood Library exterior", imageAltZh: "Georgetown 图书馆外观" },
  { id: "silver-spring", name: "Silver Spring", zh: "Silver Spring", place: "Maryland", placeZh: "马里兰州", image: "hc-campus-silver-spring.webp", imageAlt: "Silver Spring classroom", imageAltZh: "Silver Spring 真实课堂" },
  { id: "rockville", name: "Rockville Towncenter", zh: "Rockville Towncenter", place: "Rockville Memorial Library, MD", placeZh: "Rockville 纪念图书馆，马里兰州", image: "hc-campus-rockville.webp", imageAlt: "Rockville Memorial Library entrance", imageAltZh: "Rockville Memorial 图书馆入口" },
];
// Public program descriptions: placements are based on readiness rather than fixed ages.
const descriptions = [
  { key: "step-in", description: "Build a strong foundation through vocabulary, sentence formation, and early literacy skills such as character recognition and stroke order. We emphasize confidence, engagement, and a natural feel for Chinese.", zh: "通过词汇积累、句子表达、汉字识读与笔顺打下扎实基础，培养孩子的自信、学习兴趣和中文语感。" },
  { key: "step-up", description: "Expand sentence patterns and strengthen reading and writing. Students work with more structured texts, develop comprehension, and apply Chinese in meaningful contexts.", zh: "拓展句型，加强阅读和书写能力。通过更有结构的文本培养理解力，并在有意义的情境中运用中文。" },
  { key: "step-beyond", description: "Deepen reading comprehension, develop more complex writing, and communicate in real-life situations. Students express ideas independently and apply their skills through authentic project-based learning.", zh: "深化阅读理解、发展更复杂的写作与真实情境中的交流能力，鼓励孩子独立表达，并在真实的项目式学习中运用语言。" },
  { key: "math", nameZh: "数学拓展", description: "Grade-level Math Enrichment aligned with Common Core standards.", zh: "与 Common Core 标准相衔接的分年级数学拓展课程。" },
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
    ...extra, name: level.name,
    time: formatTimeRange(key === "math" ? level.math : level.chinese),
  };
});
export const personalized = [
  { tag: "ONLINE", tagZh: "线上", title: "Online Classes", zh: "线上课程", items: [
    { id: "online-group", title: "Group Classes", zh: "中文小组课", detail: "Small-group Chinese classes grouped by language proficiency.", detailZh: "分级中文小组课程。" },
    { id: "online-private", title: "Private Chinese", zh: "一对一中文", detail: "One-on-one support, wherever you are.", detailZh: "不受地域限制的一对一中文学习。" },
  ]},
  { tag: "IN PERSON", tagZh: "线下", title: "In-Person Private Classes", zh: "线下一对一课程", items: [
    { id: "in-person-chinese", title: "Private Chinese", zh: "一对一中文", detail: "Personalized lessons with our teachers.", detailZh: "根据孩子的能力与需求定制课程。" },
    { id: "in-person-math", title: "Private Math", zh: "一对一数学", detail: "Concept-first math, in Chinese or English.", detailZh: "注重概念理解，可使用中文或英文教学。" },
  ]},
];
export const reasons = [
  { title: "Experienced Teachers", zh: "专业教师", detail: "Our lead teachers bring Chinese immersion classroom experience.", detailZh: "我们的主讲教师拥有中文沉浸式课堂教学经验。" },
  { title: "Our Own Curriculum", zh: "自主研发课程", detail: "YCT/HSK-aligned, with original picture books and practice.", detailZh: "结合 YCT/HSK 学习目标，配套原创绘本与练习。" },
  { title: "Rich Learning Resources", zh: "丰富学习资源", detail: "Bilingual follow-up emails, YouTube learning videos, and home practice materials.", detailZh: "双语课后邮件、YouTube 学习视频及家庭练习资料。" },
  { title: "Small Class Settings", zh: "小班教学", detail: "No more than eight students per class, with room for every child to participate and receive individual attention.", detailZh: "每班不超过八名学生，让每个孩子有更多参与和获得个别指导的机会。" },
];
export const faqs = [
  { q: "Can I support my child if I don’t speak Chinese?", qZh: "家长不会中文，也能帮助孩子学习吗？", a: "Yes. Our bilingual follow-up materials and at-home practice help families support learning even if they do not speak Chinese.", aZh: "可以。我们的双语课后资料与家庭练习，帮助不会中文的家长也能陪伴孩子学习。" },
  { q: "Which level is right for my child?", qZh: "我的孩子适合哪个级别？", a: "We consider current Chinese proficiency, prior experience, and developmental readiness. A free trial helps us get to know your child and recommend a suitable class.", aZh: "我们综合考虑中文水平、学习经历与发展阶段，通过试听了解孩子并推荐适合的课程。" },
  { q: "Can my child make up a missed class?", qZh: "缺课可以补课吗？", a: "Please contact our team about the arrangements for your program. Availability and policies may differ by class.", aZh: "请联系我们了解所报名课程的具体安排，补课政策可能因课程而异。" },
  { q: "How do we enroll after a free trial?", qZh: "试听后如何报名？", a: "After the trial, our team will discuss a suitable program with your family and share the current enrollment details.", aZh: "试听后，老师会与您沟通适合的课程及最新报名信息。" },
  { q: "Are online classes available?", qZh: "可以参加线上课程吗？", a: "Yes. We offer online small-group Chinese classes and one-on-one Chinese lessons. Private math lessons are offered in person.", aZh: "可以。我们提供线上中文小组课与一对一中文课；数学一对一课程为线下教学。" },
  { q: "Where can I find current tuition and dates?", qZh: "如何了解最新学费与日期？", a: "Current Sunday and personalized program schedules and tuition are available on their enrollment pages. Please contact us for details at other locations.", aZh: "周日及个性化课程的最新课表与学费可在报名页面查看；其他教学点的详细信息请联系我们。" },
];

// Content adapted from the provided 2027 program description and YCT & HSK guide.
export const programPlacement = {
  en: "We offer three levels of Chinese instruction based primarily on each child’s language foundation and proficiency, alongside developmental readiness. Our goal is to support every child at the right stage of learning.",
  zh: "我们以孩子的中文基础与实际语言水平为主要依据，并结合发展阶段安排三个级别的中文课程，让每个孩子在适合自己的阶段学习。",
};
export const tutoring = {
  en: "Optional pre- and after-class tutoring sessions help students review class content, receive homework support, strengthen areas that need additional practice, and build confidence through read-alouds, role-play, guided practice, and individualized support.",
  zh: "我们提供可选的课前与课后中文辅导，通过课堂内容复习、作业支持、针对性练习、朗读、角色扮演和个别指导，帮助孩子巩固学习成果并增强自信。",
};
export const mathProgram = {
  en: "Our three grade-level groups run at the same time from 11:00 AM–12:00 PM. Lessons align with Common Core standards and grade-level academic skills, focusing on major mathematical concepts and units. Guided instruction, hands-on activities, problem-solving, and targeted practice develop number sense, mathematical reasoning, confidence, and flexible strategies. Students may enroll in Math Enrichment alongside their Chinese classes or as a standalone class, depending on their learning needs and schedule.",
  zh: "三个年级组均在上午 11 点至中午 12 点同时上课。课程与 Common Core 标准及各年级学习目标相衔接，聚焦核心数学概念与单元，通过引导教学、动手活动、问题解决和针对性练习培养数感、数学推理、自信与灵活的解题策略。学生可根据学习需求与时间安排，将数学拓展与中文课程搭配报名，或单独报名。",
};
export const assessmentContent = [
  { title: "YCT · Youth Chinese Test", zh: "YCT · 青少年汉语考试", detail: "An internationally recognized Chinese proficiency assessment for young learners of Chinese as a second language. Its four written levels help students track listening and reading development, vocabulary, and everyday communication foundations.", detailZh: "面向中文非母语青少年学习者的国际中文水平评估。笔试设四个级别，帮助孩子了解听力、阅读、词汇及日常交流基础的发展。", goal: "A meaningful first milestone: build confidence, identify progress, and work toward a recognized record of achievement.", goalZh: "通过适合孩子的学习里程碑，建立自信、了解学习进步，并逐步获得具有认可度的学习成果记录。" },
  { title: "HSK · Chinese Proficiency Test", zh: "HSK · 汉语水平考试", detail: "An internationally recognized Chinese proficiency assessment for non-native speakers. As students develop stronger language skills, HSK can help them set goals in listening, reading, and writing appropriate to their level.", detailZh: "面向中文非母语学习者的国际中文水平评估。随着语言能力提升，学生可通过 HSK 在相应级别设立听力、阅读与写作学习目标。", goal: "An opportunity to continue developing Chinese proficiency and build foundations for future academic pathways, including AP Chinese.", goalZh: "持续提升中文能力，为未来的学术学习路径（包括 AP 中文）建立基础。" },
];
export const values = [
  { title: "Child First", zh: "孩子优先", detail: "Every decision starts with the child.", detailZh: "每一个决定，都从孩子出发。" },
  { title: "Personalized Learning", zh: "因材施教", detail: "Every child deserves a learning path that fits their growth.", detailZh: "每一个孩子，都值得不同的成长方式。" },
  { title: "Learning through Experience", zh: "体验成长", detail: "Learn through authentic experiences and grow through cross-cultural exchange.", detailZh: "在真实的体验中学习，在跨文化交流中成长。" },
  { title: "Innovation with Purpose", zh: "守正创新", detail: "Honor our roots while welcoming thoughtful innovation.", detailZh: "传承但不守旧，创新但不忘本。" },
  { title: "Embrace the World", zh: "拥抱世界", detail: "Understand different cultures and respect every difference.", detailZh: "理解不同文化，尊重每一种差异。" },
];
