import { useSchoolDay } from "../data/useSchoolDay";
import logo from "../assets/logo-panda.png";
import { celebrationOpen } from "./celebration";
import { Link } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext";
import { reasons } from "./siteData";
import { pastEvents } from "./eventArchive";

export const channel = "https://www.youtube.com/@HelloChinese-ow3dw/videos";
const useCopy = () => { const {lang} = useLanguage(); return (en,zh) => lang === "zh" ? zh : en; };

const titleDashes = <span className="hc-title-dashes">--</span>;

export function EventTitle({ title }) {
  const [name, edition] = title.split(" — ");
  return edition ? <>{name} <span className="hc-event-edition">— {edition}</span></> : name;
}

export function CultureTimeline() {
  const c = useCopy();
  const open = celebrationOpen(useSchoolDay());
  return <section id="cultural-events" className="hc-offer-section hc-culture">
    <div className="hc-wrap"><div className="hc-offer-title"><h2>{c("Our Chinese Cultural Events","我们的中华文化活动")}</h2><p>{c("Bringing culture into students’ lives to be seen, experienced, and truly understood.","让文化走进孩子的生活，被看见、被体验，也被真正理解。")}</p></div>
    {/* Improve contrast in the two small archival photos without regenerating faces. */}
    <svg width="0" height="0" aria-hidden="true" style={{position:"absolute"}}>
      <defs><filter id="hc-archive-detail" colorInterpolationFilters="sRGB">
        <feGaussianBlur stdDeviation="0.9" result="soft"/>
        <feComposite in="SourceGraphic" in2="soft" operator="arithmetic" k2="1.55" k3="-0.55"/>
      </filter></defs>
    </svg>
    <ol className="hc-event-timeline">
      {pastEvents.map(event => <li key={event.slug}>
        <Link className="hc-event-link" to={"/events/" + event.slug} state={{ returnAnchor: "cultural-events" }}>
          <div className="hc-event-photo">
            <img className={event.photoClass} src={"/assets/" + event.image} alt="" loading="lazy"/>
          </div>
          <div className="hc-event-copy">
            <p className="hc-event-date">{c(event.date,event.dateZh)}</p>
            <h3>{c(<EventTitle title={event.title}/>,event.zh)}</h3>
            <p className="hc-event-place">{c(event.location, event.locationZh)}</p>
          </div>
          <span className="hc-event-chevron" aria-hidden="true"/>
        </Link>
      </li>)}
    </ol>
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

export function TourDestination() {
  const c = useCopy();
  return c(
    <><span>Beijing <small>(the capital of China)</small></span> <span>&amp; Shandong Province</span></>,
    <>北京<small>（中国首都）</small>与山东省</>
  );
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
      <div className="hc-tour-copy">
        <p className="hc-kicker">{c("Our 2026 Journey in China","2026 年首期游学")}</p>
        <h3>{c("13 days. Three families. Four cities.","13 天 · 3 组家庭 · 4 座城市")}</h3>
        <p>{c(
          "In the summer of 2026, our inaugural study tour brought families to Beijing, Jinan, Qufu, and Tai’an to experience China’s rich history and culture firsthand.",
          "2026 年夏天，首期游学带领家庭走进北京、济南、曲阜和泰安，亲身感受中国悠久的历史与丰富的文化。"
        )}</p>
        <div className="hc-tour-next">
          <p className="hc-kicker">{c("SUMMER 2027","2027 年暑期")}</p>
          <h3 className="hc-tour-destination"><TourDestination/></h3>
          <p className="hc-tour-period">{c("June–July 2027 · 13 days","2027 年 6–7 月 · 13 天")}</p>
          <p>{c("Our next journey is taking shape. Details will be shared as they are finalized.","新一年的游学正在筹备中，详细安排确认后将陆续发布。")}</p>
          <Link className="hc-button" to="/study-tour-interest" state={{returnAnchor:"china-study-tour"}}>{c("I’m Interested","我感兴趣")} →</Link>
        </div>
      </div>
    </div>
  </section>;
}

export function TestCenter() {
  const c = useCopy();
  return <section id="yct-hsk" className="hc-offer-section hc-test-center">
    <div className="hc-wrap hc-test-inner">
      <div>
        <p className="hc-kicker">{c("Chinese Proficiency Certificates","中文水平证书")}</p>
        <h2>{c("Authorized YCT & HSK Exam Services","YCT 与 HSK 考试")}</h2>
        <p>{c(
          "Hello Chinese offers authorized YCT and HSK examination services, helping learners measure their progress and earn internationally recognized Chinese proficiency certificates. Testing is open to all Chinese language learners.",
          "你好中文提供经授权的 YCT 和 HSK 考试服务，帮助学习者了解自己的进步，获得国际认可的中文水平证书。欢迎所有中文学习者参加考试。"
        )}</p>
        <div className="hc-test-actions">
          <Link className="hc-button hc-green" to="/yct-hsk" state={{returnAnchor:"yct-hsk"}}>{c("More Details About YCT & HSK","了解 YCT 与 HSK 详情")} →</Link>
          <Link className="hc-button" to="/yct-hsk/inquiry" state={{returnAnchor:"yct-hsk"}}>{c("Inquire About Testing","咨询考试事宜")} →</Link>
        </div>
      </div>
      <div className="hc-test-marks" lang="en">
        <div>
          <strong>YCT</strong>
          <span>(Youth Chinese Test)</span>
          <span lang="zh-CN">中小学生汉语考试</span>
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
  return <div className="hc-offers">
    <CultureTimeline/><StudyTour/><TestCenter/>
  </div>;
}

export function InOurClassroom({ detail = false }) {
  const c = useCopy();
  if (detail) return <ClassroomCards/>;
  // The available photographs document real teachers and classroom participation.
  return <section className="hc-wrap hc-classroom" id="our-classroom"><div className="hc-offer-title"><h2>{c("Learning at Hello Chinese","走进我们的课堂")}</h2></div>
    <div className="hc-classroom-feature">
      <img
        src="/assets/hc-guided-practice-1620.webp"
        srcSet="/assets/hc-guided-practice-810.webp 810w, /assets/hc-guided-practice-1620.webp 1620w"
        sizes="(max-width: 850px) calc(100vw - 34px), min(59vw, 722px)"
        width="1620" height="1080" loading="lazy"
        alt={c("A Hello Chinese teacher points to a workbook as a child follows along with a pencil", "你好中文老师指着练习册，孩子握着铅笔跟着看")}
      />
      <div><blockquote>{c("At Hello Chinese, everything we do begins with the child. We believe every child deserves to be seen, understood, and supported as they learn and grow in their own way.","在你好中文，我们做的每一件事都从孩子出发。我们相信，每个孩子都值得被看见、被理解，也值得在按自己的节奏学习和成长时得到支持。")}</blockquote><p>{c("Our Shared Beliefs","我们共同的教育理念")}</p><Link className="hc-text-link" to="/why-hello-chinese">{c("Explore Our Strengths","了解我们的教学优势")} →</Link></div>
    </div>
  </section>;
}

function ClassroomCards() {
  const c = useCopy();
  return <div className="hc-classroom-cards hc-wrap">{reasons.map((item,i) => <article key={item.title} className="hc-classroom-card">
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
    <h2>{c(item.title,item.zh)}</h2><p>{c(item.detail,item.detailZh)}</p>
  </article>)}</div>;
}
