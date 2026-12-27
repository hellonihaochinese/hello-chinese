// Kept independent of the browser so Vite and React use the same page copy.
// No form input, checkout state, query strings or tracking values belong here.
import { pastEvents } from "./eventArchive.js";

const page = (title, description, zhTitle, zhDescription) =>
  ({ en: [title, description], zh: [zhTitle, zhDescription] });

const publicPages = {
  "/": page("Chinese Classes for Kids in the DC Area",
    "Explore weekend Chinese classes for babies, toddlers and older children in Washington, DC and Maryland, plus online lessons, tutoring and cultural events.",
    "大华盛顿地区少儿中文课", "了解婴幼儿中文启蒙课、少儿周末中文课程、线上课、一对一辅导和亲子文化活动。"),
  "/programs": page("Chinese Programs for Children",
    "Compare weekend classes, online Chinese lessons and in-person private tutoring. Find a program that fits your child’s interests and schedule.",
    "少儿课程总览", "比较周末班、线上中文课和线下一对一辅导，选择适合孩子的学习方式。"),
  "/programs/weekend": page("Weekend Chinese Class Locations in DC and Maryland",
    "Find a weekend class in Eastern Market, Georgetown, Silver Spring or Rockville. Explore Sunday Chinese and math at The Yard.",
    "周末课程与教学点", "了解大华盛顿地区的四个教学点，查看 The Yard 的周日中文课和数学课。"),
  "/programs/weekend/dc-the-yard": page("Sunday Chinese & Math at The Yard in DC",
    "Explore Sunday Chinese classes from Step-In to Step-Beyond, learning support and math enrichment at our Eastern Market flagship campus.",
    "The Yard 周日中文与数学课", "查看 Eastern Market 旗舰校区的三级中文课、学习辅导、数学拓展和报名信息。"),
  "/programs/weekend/georgetown": page("Chinese Classes in Georgetown, Washington DC",
    "Explore weekly Step-In, Step-Up and Step-Beyond Chinese classes on Saturdays from 4:30–5:30 PM at Georgetown Neighborhood Library.",
    "Georgetown 中文课", "了解 Georgetown 社区图书馆每周六下午 4:30–5:30 的中文分级课程、分班测评和学费。"),
  "/programs/weekend/silver-spring": page("Chinese Classes in Silver Spring, MD",
    "Monthly Chinese classes for babies and toddlers ages 6–36 months in Silver Spring’s Sligo Creek area. Classes meet on the second Saturday of each month.",
    "Silver Spring 中文课", "Silver Spring 婴幼儿中文启蒙课适合 6–36 个月的宝宝，每月第二个周六上课。报名后提供具体地址。"),
  "/programs/weekend/rockville": page("Chinese Classes in Rockville Town Center, MD",
    "Learn about weekend Chinese classes for children at Rockville Memorial Library and request a free trial.",
    "Rockville Town Center 中文课", "了解 Rockville 纪念图书馆的周末少儿中文课，申请试听或提交报名意向。"),
  "/programs/personalized": page("Online Lessons & In-Person Tutoring",
    "Explore online Chinese lessons and private in-person Chinese or math tutoring based on your child’s learning goals.",
    "线上课与线下私教", "了解线上中文课和线下一对一中文或数学辅导。"),
  "/programs/personalized/online-classes": page("Online Chinese Classes for Kids",
    "Compare small-group and one-on-one online Chinese lessons for children. See lesson plans and tuition for each format.",
    "线上少儿中文课", "比较线上小组课与一对一中文课，了解课时安排和学费。"),
  "/programs/personalized/in-person-classes": page("Private Chinese & Math Tutoring in the DC Area",
    "Explore one-on-one Chinese and math lessons in person. Find out how a teacher can tailor lessons to your child’s needs.",
    "线下一对一中文与数学辅导", "了解老师如何根据孩子的学习目标安排线下中文课或数学辅导。"),
  "/yct-hsk": page("YCT & HSK Exams in the DC Area",
    "Compare YCT and HSK exams, explore the levels and request a short assessment to find the right test for you or your child.",
    "YCT 与 HSK 考试", "了解 YCT 和 HSK 的适合人群、考试内容和级别。欢迎在读学员及校外学习者咨询考试，或申请简短的中文水平测评。"),
  "/why-hello-chinese": page("What Makes Us Different",
    "Meet our Chinese immersion teachers, explore our original curriculum and see how small classes and at-home resources support your child.",
    "我们的教学特色", "认识我们的中文沉浸式教学团队，了解原创教材、课后学习资源和小班教学。"),
  "/about-us": page("Our Story & Teaching Philosophy",
    "Meet the founders of Hello Chinese and discover how language learning and cultural experiences bring families together in the DC area.",
    "关于我们", "了解你好中文创办人的故事，以及我们如何通过语言学习和文化体验连接大华盛顿地区的家庭。"),
  "/faq": page("Parents’ Questions About Chinese Classes",
    "Find answers about starting age, learning Chinese as a beginner, class placement, tuition, make-up lessons and enrollment.",
    "家长常见问题", "了解入学年龄、零基础学习、分班、学费、补课和报名安排。"),
  "/free-trial": page("Request a Free Trial Class",
    "Choose a program or location and tell us about your child. Our team will follow up to arrange a free trial class.",
    "申请免费试听", "选择课程或教学点，填写孩子的基本信息，老师会联系您安排免费试听。"),
  "/study-tour-interest": page("Family Study Tours in China",
    "Learn about our family study tours in China and join the interest list for updates on future trips.",
    "中国亲子游学", "了解你好中文的亲子游学计划，登记意向以获取后续行程信息。"),
};
for (const event of pastEvents) {
  const venue = (event.location === "Washington, DC" ? "in " : "at ") + event.location;
  publicPages["/events/" + event.slug] = page(
    event.title,
    "See photos and highlights from our cultural event " + venue + " (" + event.date + ").",
    event.zh, "回顾你好中文" + event.dateZh + "的" + event.zh + "，查看现场照片和活动亮点。");
}

// These links are shareable, but seasonal notices and multi-step forms should
// never compete with public program pages in search results.
const otherPages = {
  "/yct-hsk/inquiry": page("YCT & HSK Testing Inquiry",
    "Ask Hello Chinese about an exam or request a short Chinese placement assessment to choose a test and level.",
    "YCT 与 HSK 考试咨询", "提交考试意向或申请中文水平测评，请老师协助选择合适的考试和级别。"),
  "/programs/weekend/dc-the-yard/apply": page("Enroll at The Yard", "Choose a Sunday program at our Eastern Market campus.", "The Yard 报名", "选择 Eastern Market 校区的周日课程。"),
  "/placement": page("Spring Placement Days", "Check placement session availability at The Yard for new and returning families.", "春季分班日", "新老学员家庭可查看 The Yard 春季分班场次和预约状态。"),
  "/events/lunar-new-year": page("Lunar New Year at The Yard", "Find family activities, event details and RSVP information for our Lunar New Year celebration.", "春节庆典", "查看 The Yard 春节亲子活动内容和预约信息。"),
  "/Terms": page("Program Terms", "Read the terms for Hello Chinese classes, tuition and enrollment.", "课程条款", "查看你好中文课程、学费和报名条款。"),
  "/FreeTrial": page("Sunday Trial Class", "Request a Sunday trial at The Yard.", "周日试听", "申请 The Yard 周日课程试听。"),
};
for (const [slug, label, zh] of [
  ["", "Course Enrollment", "课程报名"], ["/Sunday", "Sunday Program Enrollment", "周日课程报名"],
  ["/Saturday", "Saturday Program", "周六课程"], ["/Private", "Private Lessons", "私教课程"],
  ["/Personalized", "Lesson Packages & Applications", "课程套餐与报名申请"],
  ["/Step-In", "Step-In", "Step-In 启蒙班"], ["/Step-Up", "Step-Up", "Step-Up 进阶班"],
  ["/Step-Beyond", "Step-Beyond", "Step-Beyond 提升班"], ["/Math", "Math Enrichment", "数学拓展"],
  ["/Sundays", "Select Class Dates", "选择上课日期"], ["/Registration", "Complete Registration", "填写报名资料"],
]) {
  otherPages["/Enroll" + slug] = page(label, label + " at Hello Chinese. Review program details and enrollment options.", zh, "查看你好中文的" + zh + "信息与报名安排。");
}
for (const [id, name] of [["georgetown","Georgetown"],["silver-spring","Silver Spring"],["rockville","Rockville Town Center"]]) {
  otherPages["/programs/weekend/" + id + "/apply"] = page(name + " Class Enrollment Form",
    "Request enrollment in weekend classes in " + name + ". Our team will contact you to confirm class arrangements.",
    name + " 课程报名", "提交 " + name + " 周末班报名申请，老师将通过邮件联系您确认课程安排。");
}
export const publicPaths = Object.keys(publicPages);
const pages = {...publicPages, ...otherPages};
export const pagePaths = Object.keys(pages);
export const siteName = "Hello Chinese";
export const cover = "/assets/hello-chinese-share.jpg";
export const canIndex = origin => ["https://hellochinese.info", "https://www.hellochinese.info"].includes(origin);

export function pageInfo(pathname, lang, origin) {
  const path = pathname.replace(/\/+$/, "") || "/";
  const key = pagePaths.find(p => p.toLowerCase() === path.toLowerCase());
  const zh = lang === "zh";
  const [name, description] = pages[key]?.[zh ? "zh" : "en"] ?? publicPages["/"][zh ? "zh" : "en"];
  const title = name + (zh ? " | 你好中文" : " | " + siteName);
  const url = origin + (key || "/");
  const image = origin + cover;
  const alt = zh ? "你好中文熊猫校徽与水墨长城" : "Hello Chinese panda logo and the Great Wall";
  const tags = {
    description,
    robots: canIndex(origin) && publicPaths.includes(key) ? "index,follow,max-image-preview:large" : "noindex,follow",
    "og:site_name": siteName, "og:type": "website", "og:locale": zh ? "zh_CN" : "en_US",
    "og:title": title, "og:description": description, "og:url": url,
    "og:image": image, "og:image:width": "1200", "og:image:height": "630",
    "og:image:type": "image/jpeg", "og:image:alt": alt,
    "twitter:card": "summary_large_image", "twitter:title": title, "twitter:description": description,
    "twitter:image": image, "twitter:image:alt": alt,
  };
  return {title, url, tags};
}
export const tagType = key => key.startsWith("og:") ? "property" : "name";
