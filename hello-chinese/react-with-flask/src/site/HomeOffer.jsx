import logo from "../assets/logo-panda.png";
import { celebrationOpen } from "./celebration";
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
  { date: "February 2024", dateZh: "2024 年 2 月", title: "Lunar New Year Celebration -- Year of the Dragon", zh: "甲辰龙年新春庆祝活动", location: "Martin Luther King Jr. Memorial Library, DC", detail: "Over 30 families and 100 attendees explored Hanfu, traditional clay art, zodiac stories and calligraphy.", detailZh: "30 余组家庭、100 余位来宾体验汉服、传统泥塑、生肖故事与书法。", image: "hc-event-2024.webp", photoClass: "hc-event-performance" },
  { date: "February 2026", dateZh: "2026 年 2 月", title: "Lunar New Year & Grand Opening", zh: "春节活动暨开业庆典", location: "The Yard, Washington, DC", detail: "We celebrated the Lunar New Year in our new home with our Hello Chinese community.", detailZh: "我们与你好中文大家庭在自己的新家共同庆祝春节。", image: "hc-event-2026.webp", photoClass: "hc-event-archive" },
  { date: "April 2026", dateZh: "2026 年 4 月", title: "Terracotta Warriors Cultural Event", zh: "兵马俑专场文化活动", location: "Embassy of the People's Republic of China, Washington, DC", detail: "Our teaching team supported a special cultural event celebrating Chinese history and heritage.", detailZh: "你好中文教师团队助力中国历史与文化遗产特色活动。", image: "hc-event-embassy.webp", photoClass: "hc-event-archive" },
];

export function CampusTiles({ home = false }) {
  const { lang } = useLanguage();
  const zh = lang === "zh";
  const compact = home && !zh;
  return <div className={compact ? "hc-campus-tiles hc-campus-tiles-compact" : "hc-campus-tiles"}>{campuses.map(campus => <Link key={campus.id} className={"hc-campus-tile" + (campus.flagship ? " hc-campus-primary" : "")} to={campusLink(campus.id)}>
    <img src={"/assets/" + campus.image} alt={zh ? campus.imageAltZh : campus.imageAlt} loading="lazy" />
    <div className="hc-campus-tile-copy">
      {campus.flagship && <span className="hc-campus-badge">{compact ? campus.name : "DC · Eastern Market"}</span>}
      <h3>{compact ? campus.homeTitle : zh ? campus.zh : campus.name}</h3>
      {!compact && <p>{zh ? campus.placeZh : campus.place}</p>}
    </div>
    <span className="hc-campus-arrow" aria-hidden="true">↗</span>
  </Link>)}</div>;
}

const titleDashes = <span className="hc-title-dashes">--</span>;

function EventTitle({ title }) {
  const [name, edition] = title.split(" -- ");
  return edition ? <>{name} <span className="hc-event-edition">{titleDashes} {edition}</span></> : name;
}

export function CultureTimeline() {
  const c = useCopy();
  const open = celebrationOpen();
  return <section id="cultural-events" className="hc-offer-section hc-culture">
    <div className="hc-wrap"><div className="hc-offer-title"><h2>{c("Our Chinese Cultural Events","我们的中华文化活动")}</h2><p>{c("Bringing culture into students’ lives to be seen, experienced, and truly understood.","让文化走进孩子的生活，被看见、被体验，也被真正理解。")}</p></div>
    {/* Improve contrast in the two small archival photos without regenerating faces. */}
    <svg width="0" height="0" aria-hidden="true" style={{position:"absolute"}}>
      <defs><filter id="hc-archive-detail" colorInterpolationFilters="sRGB">
        <feGaussianBlur stdDeviation="0.9" result="soft"/>
        <feComposite in="SourceGraphic" in2="soft" operator="arithmetic" k2="1.55" k3="-0.55"/>
      </filter></defs>
    </svg>
    <ol className="hc-event-timeline">{events.map(event => <li key={event.title}>
      <div className="hc-event-photo"><img className={event.photoClass} src={"/assets/"+event.image} alt={c(event.title,event.zh)} loading="lazy"/></div>
      <div className="hc-event-copy"><p className="hc-event-date">{c(event.date,event.dateZh)}</p><h3>{c(<EventTitle title={event.title}/>,event.zh)}</h3><p className="hc-event-place">{event.location}</p><p>{c(event.detail,event.detailZh)}</p></div>
    </li>)}</ol>
    <article className="hc-event-next hc-panel">
      <div>
        <p className="hc-kicker">{open
          ? c("COMING NEXT · FEBRUARY 7, 2027","即将举行 · 2027 年 2 月 7 日")
          : c("FEBRUARY 7, 2027","2027 年 2 月 7 日")}</p>
        <h3>{c(<>Hello Chinese Lunar New Year Celebration <span className="hc-keep">2027 {titleDashes}</span> <span className="hc-keep">Year of the Goat</span></>,"2027 春节庆祝活动")}</h3>
        <p className="hc-event-place">The Yard · Eastern Market, Washington, DC</p>
        {open && <>
          <p>{c("Join us to welcome the Year of the Goat with cultural activities and community celebration.","一起迎接羊年，在丰富的文化活动中与社区家庭共庆新春。")}</p>
          <p className="hc-small">{c("Admission is free for enrolled Hello Chinese families. All other families pay $20 per family.","已报名的你好中文家庭免费参加。其他家庭每户 20 美元。")}</p>
        </>}
      </div>
      {open
        ? <Link className="hc-button" to="/events/lunar-new-year">{c("I’m Interested","我感兴趣")} →</Link>
        : <p className="hc-small">{c("Registration is closed.", "报名已结束。")}</p>}
    </article>
    </div>
  </section>;
}

export function StudyTour() {
  const c = useCopy();
  return <section id="china-study-tour" className="hc-offer-section hc-tour hc-wrap">
    <div className="hc-offer-title">
      <p className="hc-kicker" lang="en">Hello Journey Program · International Study Tours</p>
      <h2>{c("China Study Tour","中国文旅游学")}</h2>
      <p>{c("At Hello Chinese, we believe children learn Chinese through authentic experiences and grow through cross-cultural exchange.","在你好中文，我们相信孩子能在真实的生活体验中学习中文，在跨文化交流中成长。")}</p>
    </div>
    <div className="hc-tour-grid"><div className="hc-tour-media"><iframe title={c("Hello Chinese 2026 China Study Tour video","你好中文 2026 中国游学视频")} src="https://www.youtube-nocookie.com/embed/07ic7HG2bL4?start=28" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen/><a className="hc-text-link" href="https://www.youtube.com/watch?v=07ic7HG2bL4&t=28s" target="_blank" rel="noopener noreferrer">{c("Watch on YouTube","在 YouTube 观看")} ↗</a></div>
    <div className="hc-tour-copy"><p className="hc-kicker">{c("Our 2026 Journey in China","2026 年首期游学")}</p><h3>{c("13 days. Three families. Four cities.","13 天 · 3 组家庭 · 4 座城市")}</h3><p>{c("In June–July 2026, our first study tour connected families with China through Beijing, Jinan, Qufu and Tai’an: from the Great Wall and traditional crafts to local life, family exchanges and a climb up Mount Tai.","2026 年 6–7 月，首期游学带领家庭走进北京、济南、曲阜与泰安，从长城、传统非遗手作，到在地生活、中美家庭交流与登泰山。")}</p><div className="hc-tour-next"><p className="hc-kicker">{c("SUMMER 2027","2027 年暑期")}</p><h3>{c("Beijing & Shandong","北京与山东")}</h3><p className="hc-tour-period">{c("June–July 2027 · 13 days","2027 年 6–7 月 · 13 天")}</p><p>{c("Our next journey is taking shape. Details will be shared as they are finalized.","新一年的游学正在筹备中，详细安排确认后将陆续发布。")}</p><a className="hc-button hc-green" href={interest("Summer 2027 China Study Tour – interest")}>{c("I’m Interested","我感兴趣")} →</a></div></div></div>
  </section>;
}

export function TestCenter() {
  const c = useCopy();
  return <section id="yct-hsk" className="hc-offer-section hc-test-center">
    <div className="hc-wrap hc-test-inner">
      <div>
        <p className="hc-kicker">{c("Chinese Proficiency Certificates","中文水平证书")}</p>
        <h2>{c("Authorized YCT & HSK Exam Services","YCT 与 HSK 考试")}</h2>
        <p>{c("Meaningful milestones for every Chinese language learner.","让每位学习者都能看见自己的进步。")}</p>
        <p>{c(
          <>Hello Chinese offers authorized HSK and YCT (International Chinese Proficiency Tests) examination services and helps students prepare for these internationally recognized assessments, sponsored by <strong>the Center for Language Education and Cooperation (CLEC) under China’s Ministry of Education</strong>.</>,
          <>你好中文提供经授权的 HSK 和 YCT 考试服务，并帮助学生备考。这两项国际认可的中文水平考试由<strong>中国教育部中外语言交流合作中心（CLEC）</strong>主办。</>
        )}</p>
        <p>{c("Students have the opportunity to earn official certificates and celebrate their progress in Chinese language learning. Students outside Hello Chinese are also welcome to inquire about testing.","学生有机会获得官方证书，庆祝自己在中文学习中取得的进步。我们也欢迎校外学生咨询考试事宜。")}</p>
        <Link className="hc-button hc-green" to="/why-hello-chinese#yct-hsk-pathway">{c("What are YCT & HSK?","了解 YCT 与 HSK")} →</Link>
      </div>
      <div className="hc-test-marks" lang="en">
        <div>
          <strong>YCT</strong>
          <span>(Youth Chinese Test)</span>
          <span lang="zh-CN">青少年汉语考试</span>
        </div>
        <div>
          <strong>HSK</strong>
          <span>(Chinese Proficiency Test)</span>
          <span lang="zh-CN">汉语水平考试</span>
        </div>
      </div>
    </div>
  </section>;
}

export function WhatWeOffer() {
  const c = useCopy();
  return <div className="hc-offers"><section id="weekend-programs" className="hc-offer-section hc-weekend-offer hc-wrap">
    <div className="hc-offer-title"><h2>{c(
      <>Find a Location <span className="hc-keep">Near You {titleDashes}</span> <span className="hc-program-name">Weekend Chinese Learning Programs</span></>,
      "查找附近的教学点 · 周末学习项目"
    )}</h2></div>
    <div className="hc-weekend-copy">
      <p>{c("We offer four learning locations across the Washington, DC area.", "我们在大华盛顿地区设有四个教学点。")}</p>
      <p>{c(
        <>Our flagship location is at <strong>Eastern Market</strong> in the Capitol Hill neighborhood. We also offer classes in <strong>Georgetown</strong>, <strong>Silver Spring</strong>, and <strong>Rockville</strong>.</>,
        <>旗舰教学点位于国会山社区的 <strong>Eastern Market</strong>，另外三个教学点分别位于 <strong>Georgetown</strong>、<strong>Silver Spring</strong> 和 <strong>Rockville</strong>。</>
      )}</p>
      <p>{c("Families can explore our programs and choose the location that best suits their needs and learning goals.", "欢迎家长了解各地课程，根据孩子的需求和学习目标选择合适的教学点。")}</p>
    </div>
    <CampusTiles home/><Link className="hc-button hc-green hc-weekend-link" to="/programs/weekend">{c("Explore Our Programs","了解我们的课程")} →</Link></section>
    <CultureTimeline/><StudyTour/><TestCenter/>
  </div>;
}

export function InOurClassroom() {
  const c = useCopy();
  // The available photographs document real teachers and classroom participation.
  // A separate resource link avoids representing a generic classroom photo as a textbook sample.
  return <section className="hc-wrap hc-classroom" id="our-classroom"><div className="hc-offer-title"><p className="hc-kicker">{c("WHY HELLO CHINESE","为什么选择你好中文")}</p><h2>{c("Learning at Hello Chinese","走进我们的课堂")}</h2></div>
    <div className="hc-classroom-feature">
      <img
        src="/assets/hc-guided-practice-1620.webp"
        srcSet="/assets/hc-guided-practice-810.webp 810w, /assets/hc-guided-practice-1620.webp 1620w"
        sizes="(max-width: 850px) calc(100vw - 34px), min(59vw, 722px)"
        width="1620" height="1080" loading="lazy"
        alt={c("A Hello Chinese teacher points to a workbook as a child follows along with a pencil", "你好中文老师指着练习册，孩子握着铅笔跟着看")}
      />
      <div><blockquote>{c("At Hello Chinese, everything we do begins with the child. We believe every child deserves to be seen, understood, and supported as they learn and grow in their own way.","在你好中文，我们做的每一件事都从孩子出发。我们相信，每个孩子都值得被看见、被理解，也值得在按自己的节奏学习和成长时得到支持。")}</blockquote><p>{c("Our Shared Beliefs","我们共同的教育理念")}</p><Link className="hc-text-link" to="/why-hello-chinese">{c("Explore Our Approach","了解教学理念")} →</Link></div>
    </div>
    <div className="hc-classroom-cards">{reasons.map((item,i) => <article key={item.title} className="hc-classroom-card">
      {i===0 && <img src="/assets/hc-teachers.webp" alt={c("Hello Chinese teaching team","你好中文教学团队")} loading="lazy"/>}
      {i===1 && <div className="hc-resource-preview"><img src="/assets/hc-classroom-2023.webp" alt={c("Early Hello Chinese language-learning activity","你好中文早期语言学习活动")} loading="lazy"/></div>}
      {i===2 && <a className="hc-resource-preview hc-learning-resources" href={channel}
        target="_blank" rel="noopener noreferrer" aria-label={c("Visit the Hello Chinese YouTube channel (opens in a new tab)", "在新标签页打开你好中文 YouTube 频道")}>
        <img src={logo} alt="" loading="lazy"/>
        <span className="hc-channel-name">Hello Chinese</span>
        <span className="hc-channel-link">
          <svg viewBox="0 0 28 20" aria-hidden="true"><rect width="28" height="20" rx="5" fill="#c6231c"/><path fill="#fff" d="M11 5l8 5-8 5z"/></svg>
          {c("YouTube Channel", "YouTube 频道")}
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 13 13 3M4 3h9v9"/></svg>
        </span>
      </a>}
      {i===3 && <img src="/assets/hc-small-class.webp" alt={c("A teacher working with a small group of students","老师指导中文小班学生")} loading="lazy"/>}
      <h3>{c(item.title,item.zh)}</h3><p>{c(item.detail,item.detailZh)}</p>
    </article>)}</div>
  </section>;
}
