import { LEVELS } from "../data/enrollment";

export const campuses = [
  { id: "dc-the-yard", locationTitle: "Eastern Market, Washington DC", name: "The Yard", zh: "The Yard 旗舰教学点", flagship: true, place: "Washington, DC", placeZh: "华盛顿特区", image: "hc-campus-yard.webp", imageAlt: "The Yard building at Eastern Market", imageAltZh: "Eastern Market 的 The Yard 教学楼" },
  { id: "georgetown", locationTitle: "Georgetown, Washington DC", name: "Georgetown", zh: "Georgetown", place: "Georgetown Neighborhood Library", region: "Washington, DC", placeZh: "Georgetown 社区图书馆，华盛顿特区", image: "hc-campus-georgetown.webp", imageAlt: "Georgetown Neighborhood Library exterior", imageAltZh: "Georgetown 图书馆外观" },
  { id: "silver-spring", locationTitle: "Silver Spring, MD", name: "Silver Spring", zh: "Silver Spring", place: "Sligo Creek Area", placeZh: "马里兰州 Sligo Creek 一带",
    note: "Location details provided upon registration.", noteZh: "报名后提供具体上课地址。", image: "hc-campus-silver-spring.webp", imageAlt: "Silver Spring classroom", imageAltZh: "Silver Spring 真实课堂" },
  { id: "rockville", locationTitle: "Rockville Town Center, MD", name: "Rockville Town Center", zh: "Rockville Town Center", place: "Rockville Memorial Library", region: "MD", placeZh: "Rockville 纪念图书馆，马里兰州", image: "hc-campus-rockville.webp", imageAlt: "Rockville Memorial Library entrance", imageAltZh: "Rockville Memorial 图书馆入口" },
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
  { id: "online-classes", tuition: "personalized-online", title: "Online Classes", zh: "线上中文课程",
    intro: "Learn Chinese in a small group or one-on-one.", introZh: "可选择中文小组课或一对一课程。",
    items: [
    { id: "online-group", title: "Group Classes", zh: "中文小组课", detail: "Practice Chinese with children at a similar level.", detailZh: "和中文水平相近的孩子一起练习。" },
    { id: "online-private", title: "One-on-One Classes", zh: "一对一中文课", detail: "Meet online with a teacher who adapts each lesson to your child.", detailZh: "老师根据孩子的学习进度安排每节线上课。" },
  ]},
  { id: "in-person-classes", tuition: "personalized-private", title: "In-Person Private Classes", zh: "线下一对一课程",
    intro: "Work one-on-one with a Chinese or math teacher.", introZh: "可选择一对一中文课或数学课。",
    items: [
    { id: "in-person-chinese", title: "Private Chinese", zh: "一对一中文", detail: "Work with a teacher on your child’s Chinese learning goals.", detailZh: "根据孩子的能力与需求定制课程。" },
    { id: "in-person-math", title: "Private Math", zh: "一对一数学", detail: "Explore math concepts in Chinese or English.", detailZh: "注重概念理解，可使用中文或英文教学。" },
  ]},
];
export const reasons = [
  {
    title: "Professional Teachers", zh: "专业教师",
    detail: "Our teaching team brings together young, passionate educators with at least three years of classroom teaching experience in Chinese immersion programs. We share a genuine love for teaching and working with children.",
    detailZh: "我们的团队由一群年轻、热情的老师组成，每位老师都拥有至少三年的中文沉浸式课堂教学经验。我们热爱教学，也真心喜欢和孩子们在一起。",
  },
  {
    title: "Our Own Curriculum", zh: "自主研发课程",
    detail: "HSK- and YCT-aligned curriculum featuring original picture books, classroom exercises, and take-home workbooks, all developed by our teachers with at least three years of teaching experience in Chinese immersion programs.",
    detailZh: "我们的课程对接 HSK 和 YCT，配套原创绘本、课堂练习和课后练习册。这些教材均由拥有至少三年中文沉浸式教学经验的老师自主研发。",
  },
  {
    title: "Rich Learning Resources", zh: "丰富学习资源",
    detail: "After-class follow-up emails with lesson highlights and guidance for parents, along with a dedicated YouTube channel featuring online resources to help children reinforce their learning at home.",
    detailZh: "课后，老师会通过邮件分享本节课的学习重点和家长辅导建议。孩子还可以通过我们的 YouTube 频道获取学习资源，在家巩固课堂所学。",
  },
  {
    title: "Small Class Settings", zh: "小班教学",
    detail: "We keep our classes small, aiming for a teacher-to-student ratio of 1:5 to give each child more individualized attention and support.",
    detailZh: "我们坚持小班教学，力求将师生比保持在 1:5，让老师有更多时间关注每个孩子的需要，给予有针对性的指导和支持。",
  },
];
export const faqs = [
  {
    q: "Can I support my child if I don’t speak Chinese?", qZh: "家长不会中文，也能帮助孩子学习吗？",
    a: "Absolutely! Families do not need a Chinese-speaking background. We provide online resources for at-home learning, and our dedicated teaching team offers timely email support for any questions about homework or learning.",
    aZh: "当然可以！家长不会中文也能支持孩子学习。我们提供适合在家使用的线上学习资源。如果您对孩子的作业或学习有任何疑问，欢迎随时发邮件给教学团队，老师会及时回复。",
  },
  {
    placement: true,
    q: "Which level is right for my child?", qZh: "我的孩子适合哪个级别？",
    a: "We consider each child’s age, Chinese language background, prior learning experience, and current proficiency. Students will also complete a brief placement assessment to help us better understand their learning needs and recommend the most suitable class level.",
    aZh: "我们会综合考虑孩子的年龄、接触和使用中文的情况、以往的学习经历和目前的中文水平。孩子还会参加一次简短的分班测评，帮助我们了解孩子的学习需求，推荐最适合的班级。",
    homeOrder: 3,
  },
  {
    q: "Can my child make up a missed class?", qZh: "缺课可以补课吗？",
    a: "Yes! Missed classes are recorded in our Enrollment Tracker. Families have two flexible options:",
    aZh: "可以！我们会在 Enrollment Tracker（报名记录表）中记录孩子的缺课情况。您可以从以下两种方式中任选一种。",
    options: [
      {
        label: "Make-up Class", labelZh: "本学期补课",
        text: "Attend a class on an available date that your child has not already registered for within the same semester.",
        textZh: "在本学期内，选择一个孩子尚未报名且有空位的上课日期补课。",
      },
      {
        label: "Class Credit", labelZh: "下学期抵扣",
        text: "Carry the unused class credit forward and apply it toward tuition for the following semester.",
        textZh: "将未使用的课时结转到下一学期，用于抵扣下学期的学费。",
      },
    ],
  },
  {
    q: "How do we enroll after a free trial?", qZh: "试听后如何报名？",
    a: "After the free trial, our team will recommend the most suitable class level and corresponding program packages based on your child’s learning needs. Families can then enroll directly through our website.",
    aZh: "免费试听后，老师会根据孩子的学习需求，推荐最适合的班级和相应的课程套餐。您可以直接在官网报名。",
  },
  {
    q: "What’s the minimum age to join Hello Chinese?", qZh: "孩子最早几岁可以加入你好中文？",
    a: "Our youngest learners join Step-In between the ages of 2½ and 3. Every Step-In teacher has taught pre-K in a Chinese immersion program.",
    aZh: "孩子最早可以在两岁半到三岁之间加入 Step-In。每位 Step-In 老师都曾在中文沉浸式项目中教授学前班（Pre-K）。",
    homeOrder: 1,
  },
  {
    q: "Can my child join if they’ve never studied Chinese?", qZh: "孩子从未学过中文，可以参加吗？",
    a: "Absolutely! Step-In offers a dedicated class for beginners. Our experienced teachers guide children through their first words and phrases in Chinese. No prior experience in a Chinese immersion program is required.",
    aZh: "当然可以！Step-In 设有专门的零基础班，由经验丰富的老师带领孩子从简单的中文词句学起。孩子无需有中文基础，也不必参加过中文沉浸式项目。",
    homeOrder: 2,
  },
  { q: "Are online classes available?", qZh: "可以参加线上课程吗？", a: "Yes. We offer online small-group Chinese classes and one-on-one Chinese lessons. Private math lessons are offered in person.", aZh: "可以。我们提供线上中文小组课与一对一中文课；数学一对一课程为线下教学。" },
  { q: "Where can I find current tuition and dates?", qZh: "如何了解最新学费与日期？", a: "Current Sunday and personalized program schedules and tuition are available on their enrollment pages. Please contact us for details at other locations.", aZh: "周日及个性化课程的最新课表与学费可在报名页面查看；其他教学点的详细信息请联系我们。" },
];

export const homeFaqs = faqs
  .filter(item => item.homeOrder)
  .sort((a, b) => a.homeOrder - b.homeOrder);

// Content adapted from the provided 2027 program description and YCT & HSK guide.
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
