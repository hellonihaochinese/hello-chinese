import { Link } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext";
import { campuses, reasons } from "./siteData";

const email = "hello.nihao.chinese@gmail.com";
export const channel = "https://www.youtube.com/@HelloChinese-ow3dw/videos";
const interest = (subject) => `mailto:${email}?subject=${encodeURIComponent(subject)}`;
const campusLink = (id) => "/programs/weekend/" + id;
const useCopy = () => { const {lang} = useLanguage(); return (en,zh) => lang === "zh" ? zh : en; };
const events = [
  { date: "August 2023", dateZh: "2023 年 8 月", title: "Our First Chinese Cultural Celebration", zh: "首场中华文化展示活动", location: "Washington, DC", detail: "Calligraphy, acrobatics, tea and Chinese food brought more than 12 families together.", detailZh: "12 余组家庭共同体验书法、杂技、茶艺与中国美食。", image: "hc-event-2023.webp" },
  { date: "February 13, 2024", dateZh: "2024 年 2 月 13 日", title: "Year of the Dragon", zh: "甲辰龙年新春庆祝活动", location: "Martin Luther King Jr. Memorial Library, DC", detail: "Over 30 families and 100 attendees explored Hanfu, traditional clay art, zodiac stories and calligraphy.", detailZh: "30 余组家庭、100 余位来宾体验汉服、传统泥塑、生肖故事与书法。", image: "hc-event-2024.webp" },
  { date: "2026", dateZh: "2026 年", title: "Lunar New Year & Grand Opening", zh: "春节活动暨开业庆典", location: "The Yard · Washington, DC", detail: "We celebrated the Lunar New Year in our new home with our Hello Chinese community.", detailZh: "我们与你好中文大家庭在自己的新家共同庆祝春节。", image: "hc-event-2026.webp" },
  { date: "2026", dateZh: "2026 年", title: "Terracotta Warriors Cultural Event", zh: "兵马俑专场文化活动", location: "Embassy of China · Washington, DC", detail: "Our teaching team supported a special cultural event celebrating Chinese history and heritage.", detailZh: "你好中文教师团队助力中国历史与文化遗产特色活动。", image: "hc-event-embassy.webp" },
];

export function CampusTiles() {
  const c = useCopy();
  return <div className="hc-campus-tiles">{campuses.map(campus => <Link key={campus.id} className={"hc-campus-tile" + (campus.flagship ? " hc-campus-primary" : "")} to={campusLink(campus.id)}>
    <img src={"/assets/" + campus.image} alt={c(campus.imageAlt,campus.imageAltZh)} loading="lazy" />
    <div className="hc-campus-tile-copy">
      {campus.flagship && <span className="hc-campus-badge">DC · Eastern Market</span>}
      <h3>{c(campus.name,campus.zh)}</h3>
      <p>{c(campus.place,campus.placeZh)}</p>
    </div>
    <span className="hc-campus-arrow" aria-hidden="true">↗</span>
  </Link>)}</div>;
}

export function CultureTimeline() {
  const c = useCopy();
  return <section id="cultural-events" className="hc-offer-section hc-culture">
    <div className="hc-wrap"><div className="hc-offer-title"><h2>{c("Cultural Events","文化活动")}</h2><p>{c("Experience Chinese culture together, beyond the classroom.","在课堂之外，一起体验中华文化。")}</p></div>
    <ol className="hc-event-timeline">{events.map(event => <li key={event.title}>
      <div className="hc-event-photo"><img src={"/assets/"+event.image} alt={c(event.title,event.zh)} loading="lazy"/></div>
      <div className="hc-event-copy"><p className="hc-event-date">{c(event.date,event.dateZh)}</p><h3>{c(event.title,event.zh)}</h3><p className="hc-event-place">{event.location}</p><p>{c(event.detail,event.detailZh)}</p></div>
    </li>)}</ol>
    <article className="hc-event-next hc-panel"><div><p className="hc-kicker">{c("COMING NEXT · FEBRUARY 7, 2027","未完待续 · 2027 年 2 月 7 日")}</p><h3>{c("Lunar New Year Celebration","2027 春节庆祝活动")}</h3><p className="hc-event-place">The Yard · Eastern Market, Washington, DC</p><p>{c("Join us to welcome the Year of the Goat with cultural activities and community celebration.","一起迎接羊年，在丰富的文化活动中与社区家庭共庆新春。")}</p><p className="hc-small">{c("Included for enrolled Hello Chinese families. Guest admission: estimated $15–20 (to be confirmed).","已报名的你好中文家庭免费参加；其他来宾费用预计 $15–20（待确认）。")}</p></div><div className="hc-event-actions"><Link className="hc-button" to="/Enroll/Sunday">{c("Enroll for Spring","春季报名")} →</Link><a className="hc-button hc-outline" href={interest("February 7, 2027 Lunar New Year Celebration – interest")}>{c("I’m Interested","我感兴趣")} →</a><p className="hc-small hc-muted">{c("Guest inquiries by email.","其他来宾可邮件咨询。")}</p></div></article>
    </div>
  </section>;
}

export function StudyTour() {
  const c = useCopy();
  return <section id="china-study-tour" className="hc-offer-section hc-tour hc-wrap">
    <div className="hc-offer-title"><h2>{c("China Study Tour","中国文旅游学")}</h2><p>{c("Meet the world through real experiences.","在真实体验中，与世界相见。")}</p></div>
    <div className="hc-tour-grid"><div className="hc-tour-media"><iframe title={c("Hello Chinese 2026 China Study Tour video","你好中文 2026 中国游学视频")} src="https://www.youtube-nocookie.com/embed/07ic7HG2bL4?start=28" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen/><a className="hc-text-link" href="https://www.youtube.com/watch?v=07ic7HG2bL4&t=28s" target="_blank" rel="noopener noreferrer">{c("Watch on YouTube","在 YouTube 观看")} ↗</a></div>
    <div className="hc-tour-copy"><p className="hc-kicker">{c("OUR 2026 JOURNEY","2026 年首期游学")}</p><h3>{c("13 days. Three families. Four cities.","13 天 · 3 组家庭 · 4 座城市")}</h3><p>{c("In June–July 2026, our first study tour connected families with China through Beijing, Jinan, Qufu and Tai’an: from the Great Wall and traditional crafts to local life, family exchanges and a climb up Mount Tai.","2026 年 6–7 月，首期游学带领家庭走进北京、济南、曲阜与泰安，从长城、传统非遗手作，到在地生活、中美家庭交流与登泰山。")}</p><div className="hc-tour-next"><p className="hc-kicker">{c("SUMMER 2027","2027 年暑期")}</p><h3>{c("Beijing & Shandong","北京与山东")}</h3><p className="hc-tour-period">{c("June–July 2027 · 13 days","2027 年 6–7 月 · 13 天")}</p><p>{c("Our next journey is taking shape. Details will be shared as they are finalized.","新一年的游学正在筹备中，详细安排确认后将陆续发布。")}</p><a className="hc-button hc-green" href={interest("Summer 2027 China Study Tour – interest")}>{c("I’m Interested","我感兴趣")} →</a></div></div></div>
  </section>;
}

export function TestCenter() {
  const c = useCopy();
  return <section id="yct-hsk" className="hc-offer-section hc-test-center"><div className="hc-wrap hc-test-inner"><div><p className="hc-kicker">{c("CHINESE PROFICIENCY","中文水平评估")}</p><h2>{c("YCT & HSK Test Center","YCT 与 HSK 考试")}</h2><p>{c("Meaningful milestones for every learner. We help students prepare for internationally recognized Chinese proficiency examinations and work toward official certificates. Students outside Hello Chinese are welcome to inquire about testing.","为每位孩子建立有意义的学习里程碑。我们帮助学生准备国际认可的中文水平考试，逐步取得官方学习成果证明。欢迎非本校学生咨询考试安排。")}</p><Link className="hc-button hc-green" to="/why-hello-chinese#yct-hsk-pathway">{c("What are YCT & HSK?","了解 YCT 与 HSK")} →</Link></div><div className="hc-test-marks" aria-hidden="true"><div><strong>YCT</strong><span>青少年汉语考试</span></div><div><strong>HSK</strong><span>汉语水平考试</span></div></div></div></section>;
}

export function WhatWeOffer() {
  const c = useCopy();
  return <div className="hc-offers"><section id="weekend-programs" className="hc-offer-section hc-weekend-offer hc-wrap"><div className="hc-offer-title"><h2>{c("What We Offer","我们的项目")}</h2></div>
    <div className="hc-weekend-copy"><h3>{c("Weekend Programs","周末课程")}</h3><p>{c("Leveled Chinese classes, learning support and grade-level math at The Yard, plus small-group Chinese in our local communities. Explore our four locations.","The Yard 提供分级中文、中文学习辅导及分年级数学；其他社区教学点提供小班中文课程。探索我们的四个教学点。")}</p></div><CampusTiles/><Link className="hc-button hc-green hc-weekend-link" to="/programs/weekend">{c("Explore Weekend Programs","探索周末课程")} →</Link></section>
    <CultureTimeline/><StudyTour/><TestCenter/>
  </div>;
}

export function InOurClassroom() {
  const c = useCopy();
  // The available photographs document real teachers and classroom participation.
  // A separate resource link avoids representing a generic classroom photo as a textbook sample.
  return <section className="hc-wrap hc-classroom" id="our-classroom"><div className="hc-offer-title"><p className="hc-kicker">{c("WHY HELLO CHINESE","为什么选择你好中文")}</p><h2>{c("In Our Classroom","走进我们的课堂")}</h2></div>
    <div className="hc-classroom-feature"><img src="/assets/hc-campus-silver-spring.webp" alt={c("Families and children learning together in a real Hello Chinese classroom","你好中文真实课堂中一起学习的家庭与孩子")} loading="lazy"/><div><blockquote>{c("Language is more than a subject—it is a bridge to the world.","语言不仅是一门学科，更是一座连接世界的桥梁。")}</blockquote><p>{c("Our founders’ shared belief","创始人的共同教育理念")}</p><Link className="hc-text-link" to="/why-hello-chinese">{c("Explore Our Approach","了解教学理念")} →</Link></div></div>
    <div className="hc-classroom-cards">{reasons.map((item,i) => <article key={item.title} className="hc-classroom-card">
      {i===0 && <img src="/assets/hc-teachers.webp" alt={c("Hello Chinese teaching team","你好中文教学团队")} loading="lazy"/>}
      {i===1 && <div className="hc-resource-preview"><img src="/assets/hc-classroom-2023.webp" alt={c("Early Hello Chinese language-learning activity","你好中文早期语言学习活动")} loading="lazy"/></div>}
      {i===2 && <div className="hc-resource-preview hc-learning-resources"><a href={channel} target="_blank" rel="noopener noreferrer"><span aria-hidden="true">▶</span>{c("Explore our learning videos","观看学习视频")} ↗</a></div>}
      {i===3 && <img src="/assets/hc-small-class.webp" alt={c("A teacher working with a small group of students","老师指导中文小班学生")} loading="lazy"/>}
      <h3>{c(item.title,item.zh)}</h3><p>{c(item.detail,item.detailZh)}</p>
    </article>)}</div>
  </section>;
}
