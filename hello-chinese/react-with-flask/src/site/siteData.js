import { LEVELS } from "../data/enrollment";

export const campuses = [
  { id: "dc-the-yard", locationTitle: "Eastern Market, Washington DC", name: "The Yard", zh: "The Yard 旗舰教学点", flagship: true, place: "Washington, DC", placeZh: "华盛顿特区", image: "hc-campus-yard.webp", imageAlt: "The Yard building at Eastern Market", imageAltZh: "Eastern Market 的 The Yard 教学楼" },
  { id: "georgetown", locationTitle: "Georgetown, Washington DC", name: "Georgetown", zh: "Georgetown", place: "Georgetown Neighborhood Library", region: "Washington, DC", placeZh: "Georgetown 社区图书馆，华盛顿特区", image: "hc-campus-georgetown.webp", imageAlt: "Georgetown Neighborhood Library exterior", imageAltZh: "Georgetown 图书馆外观" },
  { id: "silver-spring", locationTitle: "Silver Spring, MD", name: "Silver Spring", zh: "Silver Spring", place: "Sligo Creek Area", placeZh: "马里兰州 Sligo Creek 一带",
    note: "Location details provided upon registration.", noteZh: "报名后提供具体上课地址。", image: "hc-campus-silver-spring.webp", imageAlt: "Silver Spring classroom", imageAltZh: "Silver Spring 真实课堂" },
  { id: "rockville", locationTitle: "Rockville Town Center, MD", name: "Rockville Town Center", zh: "Rockville Town Center", place: "Rockville Memorial Library", region: "MD", placeZh: "Rockville 纪念图书馆，马里兰州", image: "hc-campus-rockville.webp", imageAlt: "Rockville Memorial Library entrance", imageAltZh: "Rockville Memorial 图书馆入口" },
];
export const saturdayClasses = {
  "silver-spring": {
    title: "Chinese for Babies & Toddlers", titleZh: "婴幼儿中文启蒙课",
    intro: "Babies and toddlers ages 6–36 months get to know the sounds of Mandarin and begin to recognize everyday words.",
    introZh: "适合 6–36 个月的宝宝。孩子在轻松的互动中熟悉中文的声音，慢慢听懂日常生活中的词语。",
    frequency: "Monthly class", frequencyZh: "每月一次",
    day: "Second Saturday of each month", dayZh: "每月第二个周六",
    time: "40–45 minutes", timeZh: "每节 40–45 分钟",
    single: 35, pack: 300,
  },
  georgetown: {
    title: "Chinese Classes", titleZh: "中文分级课程",
    intro: "We offer three levels of Chinese classes. Our teachers use your child’s age and a Chinese placement assessment to recommend Step-In, Step-Up, or Step-Beyond.",
    introZh: "我们开设 Step-In、Step-Up 和 Step-Beyond 三个级别的中文课。老师会为孩子做中文分班测评，并结合孩子的年龄推荐合适的班级。",
    frequency: "Weekly class", frequencyZh: "每周一次",
    day: "Every Saturday", dayZh: "每周六",
    time: "4:30–5:30 PM", timeZh: "下午 4:30–5:30",
    single: 40, pack: 360,
  },
};

// Public program descriptions: placements are based on readiness rather than fixed ages.
const descriptions = [
  { key: "step-in", planPath: "/Enroll/Step-In", description: "Build a strong foundation through vocabulary, sentence formation, and early literacy skills such as character recognition and stroke order. We emphasize confidence, engagement, and a natural feel for Chinese.", zh: "通过词汇积累、句子表达、汉字识读与笔顺打下扎实基础，培养孩子的自信、学习兴趣和中文语感。" },
  { key: "step-up", planPath: "/Enroll/Step-Up", description: "Expand sentence patterns and strengthen reading and writing. Students work with more structured texts, develop comprehension, and apply Chinese in meaningful contexts.", zh: "拓展句型，加强阅读和书写能力。通过更有结构的文本培养理解力，并在有意义的情境中运用中文。" },
  { key: "step-beyond", planPath: "/Enroll/Step-Beyond", description: "Deepen reading comprehension, develop more complex writing, and communicate in real-life situations. Students express ideas independently and apply their skills through authentic project-based learning.", zh: "深化阅读理解、发展更复杂的写作与真实情境中的交流能力，鼓励孩子独立表达，并在真实的项目式学习中运用语言。" },
  { key: "math", planPath: "/Enroll/Math", nameZh: "数学拓展", description: "Our three grade-level groups meet from 11:00 AM–12:00 PM. Aligned with Common Core standards, our lessons build mathematical understanding, problem-solving skills, and confidence through hands-on activities and targeted practice. Students may enroll alongside Chinese classes or independently.", zh: "三个年级组均在上午 11 点至中午 12 点上课。课程依据 Common Core 标准设计，通过动手活动和针对性练习，帮助孩子理解数学概念、提高解题能力，增强学习信心。数学课可与中文课一起报名，也可单独报名。" },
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
    ...extra,
    name: key === "math" ? level.name : `${level.name} Chinese Program`,
    nameZh: key === "math" ? extra.nameZh : `${level.name} 中文课程`,
    time: formatTimeRange(key === "math" ? level.math : level.chinese),
  };
});
export const personalized = [
  { id: "online-classes", title: "Online Classes", zh: "线上中文课程",
    intro: "Learn Chinese in a small group or one-on-one.", introZh: "可选择中文小组课或一对一课程。",
    items: [
    { id: "online-group", title: "Group Classes", zh: "中文小组课", detail: "Children practice Chinese with peers at a similar level in groups of up to 3 students.", detailZh: "每班最多 3 名学生，孩子们和中文水平相近的同伴一起练习。" },
    { id: "online-private", title: "One-on-One Online Classes", zh: "线上一对一中文课", detail: "Meet online with a teacher who adapts each lesson to your child.", detailZh: "老师根据孩子的学习进度安排每节线上课。" },
  ]},
  { id: "in-person-classes", title: "In-Person Private Classes", zh: "线下一对一课程",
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
    title: "Small Class Sizes", zh: "小班教学",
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
    a: "Our monthly Silver Spring class welcomes babies and toddlers ages 6–36 months. Children can start Step-In between the ages of 2½ and 3. Every Step-In teacher has taught pre-K in a Chinese immersion program.",
    aZh: "Silver Spring 的婴幼儿中文启蒙课面向 6–36 个月的宝宝。孩子可以在两岁半到三岁之间加入 Step-In。每位 Step-In 老师都曾在中文沉浸式项目中教授学前班（Pre-K）。",
    homeOrder: 1,
  },
  {
    q: "Can my child join if they’ve never studied Chinese?", qZh: "孩子从未学过中文，可以参加吗？",
    a: "Absolutely! Step-In offers a dedicated class for beginners. Our experienced teachers guide children through their first words and phrases in Chinese. No prior experience in a Chinese immersion program is required.",
    aZh: "当然可以！Step-In 设有专门的零基础班，由经验丰富的老师带领孩子从简单的中文词句学起。孩子无需有中文基础，也不必参加过中文沉浸式项目。",
    homeOrder: 2,
  },
  { q: "Are online classes available?", qZh: "可以参加线上课程吗？", a: "Yes. We offer online small-group Chinese classes and one-on-one Chinese lessons. Private math lessons are offered in person.", aZh: "可以。我们提供线上中文小组课与一对一中文课；数学一对一课程为线下教学。" },
  { q: "Where can I find current tuition and dates?", qZh: "如何了解最新学费与日期？",
    a: "See the Georgetown and Silver Spring location pages for Saturday classes. Sunday and personalized programs list schedules and tuition on their enrollment pages. Please contact us for Rockville details.",
    aZh: "周六课的时间和学费请查看 Georgetown 和 Silver Spring 教学点页面。周日课及个性化课程请查看对应的报名页面。Rockville 的课程详情请联系我们。" },
];

export const homeFaqs = faqs
  .filter(item => item.homeOrder)
  .sort((a, b) => a.homeOrder - b.homeOrder);

// Content adapted from the provided 2027 program description and YCT & HSK guide.
export const tutoring = {
  en: "Optional pre- and after-class tutoring sessions help students review class content, receive homework support, strengthen areas that need additional practice, and build confidence through read-alouds, role-play, guided practice, and individualized support.",
  zh: "我们提供可选的课前与课后中文辅导，通过课堂内容复习、作业支持、针对性练习、朗读、角色扮演和个别指导，帮助孩子巩固学习成果并增强自信。",
};
export const learningStages = [
  {
    id: "step-in", name: LEVELS["step-in"].name,
    goal: "Chinese Language Foundations", goalZh: "中文启蒙与基础",
    detail: "Build foundational listening, speaking, and character recognition skills through stories, games, and hands-on activities.",
    detailZh: "在听故事、做游戏和动手实践中，打好中文听说和识字基础。",
  },
  {
    id: "step-up", name: LEVELS["step-up"].name,
    goal: "YCT Levels 1–4", goalZh: "YCT 一至四级",
    detail: "Strengthen Chinese communication, reading, and writing skills while working toward YCT certification.",
    detailZh: "在准备 YCT 考试的过程中，提升中文交流、阅读和写作能力。",
  },
  {
    id: "step-beyond", name: LEVELS["step-beyond"].name,
    goal: "HSK & AP Chinese", goalZh: "HSK 与 AP 中文",
    detail: "Transition from YCT to HSK, develop advanced Chinese proficiency, and build the skills needed for AP Chinese Language and Culture.",
    detailZh: "从 YCT 逐步过渡到 HSK，进一步提升中文综合运用能力，为学习 AP 中文语言与文化课程打好基础。",
  },
];
export const values = [
  { title: "Child First", zh: "孩子优先", detail: "Every decision starts with the child.", detailZh: "每一个决定，都从孩子出发。" },
  { title: "Personalized Learning", zh: "因材施教", detail: "Every child deserves a learning path that fits their growth.", detailZh: "每一个孩子，都值得不同的成长方式。" },
  { title: "Learning through Experience", zh: "体验成长", detail: "Learn through authentic experiences and grow through cross-cultural exchange.", detailZh: "在真实的体验中学习，在跨文化交流中成长。" },
  { title: "Innovation with Purpose", zh: "守正创新", detail: "Honor our roots while welcoming thoughtful innovation.", detailZh: "传承但不守旧，创新但不忘本。" },
  { title: "Embrace the World", zh: "拥抱世界", detail: "Understand different cultures and respect every difference.", detailZh: "理解不同文化，尊重每一种差异。" },
];
