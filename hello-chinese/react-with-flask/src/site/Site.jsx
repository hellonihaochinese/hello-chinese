import { Link, Navigate, NavLink, Outlet, useLocation, useParams } from "react-router-dom";
import { Fragment, lazy, Suspense } from "react";
import logo from "../assets/logo-panda.png";
import cover from "../assets/enroll-hero.png";
import { useLanguage } from "../i18n/LanguageContext";
import { campuses, saturdayClasses, levels, personalized, faqs, homeFaqs, tutoring, learningStages, values } from "./siteData";
import { useSundayEnrollmentOpen } from "../data/useSchoolDay";
import { LunarNewYearForm } from "./LunarNewYearForm";
import { UnifiedTrialForm } from "./UnifiedTrialForm";
import { applicationPath, classPath, trialPath, useCampusTrialPath, useClassGroup } from "./classLinks";
import { WhatWeOffer, InOurClassroom } from "./HomeOffer";
import { PlacementCard, PlacementLink } from "./Placement";
import SharedFooter from "../components/Footer";
import BrandName from "../components/BrandName";
import "../styles/variables.css";
import "../components/NavBar.css";
import "./site.css";
import "./celebration.css";

const useCopy = () => {
  const { lang } = useLanguage();
  return (en, zh) => lang === "zh" ? zh || en : en;
};
const CulturalEventPage = lazy(() => import("./CulturalEventPage"));

export function SitePastEvent() {
  const c = useCopy();
  return <Suspense fallback={<p role="status" className="hc-wrap">{c("Loading event…", "正在加载活动回顾…")}</p>}>
    <CulturalEventPage/>
  </Suspense>;
}

const locationPath = "/programs/weekend#weekend-programs";
const campusPath = (id) => "/programs/weekend/" + id;
function Button({ to, children, outline = false, green = false }) {
  return <Link to={to} className={"hc-button" + (outline ? " hc-outline" : green ? " hc-green" : "")}>{children}</Link>;
}
function Header({trial}) {
  const { lang, toggleLang, t } = useLanguage();
  const c = useCopy();
  const enrolling = useSundayEnrollmentOpen();
  return <header className="hc-header">
    <div className="hc-season">{enrolling
      ? c("SPRING 2027 ENROLLMENT · JOIN US NOW!", "2027 春季课程 · 立即加入我们！")
      : c("CHINESE PROGRAMS · JOIN US NOW!", "中文课程 · 立即加入我们！")}</div>
    <div className="hc-header-main hc-wrap">
      <Link to="/" className="navbar__brand">
        <img className="navbar__logo" src={logo} alt="" />
        <span className="navbar__brand-text">
          <BrandName className="navbar__brand-name"/>
          <span className="navbar__brand-sub">{t("nav.brandSub")}</span>
        </span>
      </Link>
      <nav className="hc-nav" aria-label={c("Main navigation", "主导航")}><div className="hc-nav-links">
        <NavLink to="/programs">{c("Our Programs", "我们的课程")}</NavLink>
        <NavLink to="/why-hello-chinese">{c("Why Hello Chinese", "选择你好中文")}</NavLink>
        <NavLink to="/faq">{c("Parents FAQ", "家长常见问题")}</NavLink>
        <NavLink to="/about-us">{c("About Us", "关于我们")}</NavLink>
        <Button to={trial}>{c("Book a Free Trial", "预约免费试听")}</Button>
      </div></nav>
      <button type="button" className="navbar__lang" onClick={toggleLang} aria-label={c("Switch to Chinese", "切换至英文")}>{lang === "en" ? "中文" : "EN"}</button>
    </div>
  </header>;
}
export function SiteLayout() {
  const c = useCopy();
  const trial = useCampusTrialPath();
  return <div className="hc-site" style={{ "--hc-cover": `url("${cover}")` }}>
    <div className="hc-page-scroll">
      <a className="hc-skip" href="#hc-main">Skip to content</a>
      <Header trial={trial}/>
      <main id="hc-main"><Outlet/></main>
      <SharedFooter/>
    </div>
    <div className="hc-mobile-actions">
      <Button to="/programs" outline>{c("Find a Program", "查找课程")}</Button>
      <Button to={trial}>{c("Book a Free Trial", "预约免费试听课")}</Button>
    </div>
  </div>;
}
function SectionTitle({ title, subtitle, zh, center }) {
  return <div className={"hc-section-title" + (center ? " hc-center" : "")}><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}{zh && <p className="hc-kai" lang="zh">{zh}</p>}</div>;
}
function Slogan() {
  return <>从<span>你好</span>开始<span className="hc-sc-punct" lang="zh-CN">，</span>与<span>世界</span>相见<span className="hc-sc-punct" lang="zh-CN">！</span></>;
}
function Hero() {
  const enrolling = useSundayEnrollmentOpen();
  const c = useCopy();
  return <section className="hc-hero"><div className="hc-hero-copy">
    <span className="hc-kicker">{c("LANGUAGE · CULTURE · CONNECTION","语言 · 文化 · 连接")}</span>
    {c(<>
      <h1>Meet the World<br/>Through Chinese</h1>
      <p className="hc-slogan hc-kai" lang="zh-CN"><Slogan/></p>
    </>, <h1 lang="zh-CN"><Slogan/></h1>)}
    <p className="hc-hero-sub">{c("At Hello Chinese, we inspire the next generation through meaningful language learning and authentic cultural experiences, empowering them to explore, understand, and connect with the world.","在你好中文，我们希望通过语言学习启发下一代，用文化体验让世界彼此相连。")}</p>
    <Button to="/programs">{enrolling
      ? c("Enroll for Spring 2027", "2027 春季课程报名")
      : c("Explore Our Programs", "了解我们的课程")} →</Button>
  </div><div className="hc-hero-photo">
    <img src="/assets/hc-hero-classroom.webp" width={1536} height={1024} fetchPriority="high"
      alt={c("Three children in red Hello Chinese shirts sitting together with an open picture book", "三个孩子穿着你好中文的红色校服并排坐在桌前，桌上摊着一本绘本")} />
  </div></section>;
}
function Schedule({ detail = false, enrolling }) {
  const c = useCopy();
  const support = {name:"Chinese Learning Support Session", nameZh:"中文学习辅导课", time:"9:00 AM–12:00 PM", description:tutoring.en, zh:tutoring.zh, short:"Review, homework support and guided practice.", shortZh:"复习巩固、作业支持与引导练习。"};
  const summaries = [
    ["Vocabulary, sentences & early literacy.", "词汇、句子表达与早期读写。"],
    ["Reading, writing & structured communication.", "阅读、书写与结构化交流。"],
    ["Deeper comprehension & independent expression.", "深化理解与独立表达。"],
    ["Grade-level problem-solving · K–1, 2–3, 4–5.", "分年级数学与问题解决 · K–1、2–3、4–5。"],
  ];
  const rows = levels.map((item,i) => ({...item, short:summaries[i][0], shortZh:summaries[i][1]}));
  rows.splice(3,0,support);
  return <div className="hc-schedule">{rows.map(item => {
    const name = c(item.name, item.nameZh);
    return <div className="hc-schedule-row" key={item.name}>
      <strong>{name}</strong>
      <time>{item.time}</time>
      <p>{detail ? c(item.description,item.zh) : c(item.short,item.shortZh)}</p>
      {enrolling && item.planPath && <Link to={item.planPath} className="hc-button hc-outline hc-plan-link"
        aria-label={c(`Select Plan for ${name}`, `选择课程方案 · ${name}`)}>
        {c("Select Plan", "选择课程方案")} <span aria-hidden="true">→</span>
      </Link>}
    </div>;
  })}</div>;
}
function Locations() {
  const enrolling = useSundayEnrollmentOpen();
  const c = useCopy();
  const { lang } = useLanguage();
  const zh = lang === "zh";
  return <div className="hc-wrap hc-location-directory">
    <div className="hc-weekend-copy">
      <p>{c("We offer four learning locations across the Washington, DC area.", "我们在大华盛顿地区设有四个教学点。")}</p>
      <p>{c(
        <>Our flagship location is at <strong>Eastern Market</strong> in the Capitol Hill neighborhood. We also offer classes in <strong>Georgetown</strong>, <strong>Silver Spring</strong>, and <strong>Rockville</strong>.</>,
        <>旗舰教学点位于国会山社区的 <strong>Eastern Market</strong>，另外三个教学点分别位于 <strong>Georgetown</strong>、<strong>Silver Spring</strong> 和 <strong>Rockville</strong>。</>
      )}</p>
      <p>{c("Families can explore our programs and choose the location that best suits their needs and learning goals.", "欢迎家长了解各地课程，根据孩子的需求和学习目标选择合适的教学点。")}</p>
    </div>
    <div className={zh ? "hc-campus-tiles" : "hc-campus-tiles hc-campus-tiles-compact"}>
      {campuses.map(campus => <Link key={campus.id} id={"campus-" + campus.id}
        className={"hc-campus-tile" + (campus.flagship ? " hc-campus-primary" : "")}
        to={campusPath(campus.id)} state={{ returnAnchor: "campus-" + campus.id }}>
        <img src={"/assets/" + campus.image} alt={zh ? campus.imageAltZh : campus.imageAlt} loading="lazy"/>
        <div className="hc-campus-tile-copy">
          {campus.flagship && <span className="hc-campus-badge">{c("Flagship Campus", "旗舰校区")}</span>}
          <h2>{campus.flagship ? campus.name : c(campus.locationTitle, campus.zh)}</h2>
          <p>{campus.flagship ? c(campus.locationTitle, "华盛顿特区 Eastern Market") : c(campus.place, campus.placeZh)}</p>
          {campus.note && <p className="hc-campus-note">{c(campus.note, campus.noteZh)}</p>}
        </div>
        <svg className="hc-campus-arrow" aria-hidden="true" viewBox="0 0 20 20" width="20" height="20">
          <path d="M4 16 16 4M6 4h10v10" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </Link>)}
    </div>
    <article className="hc-panel hc-flagship">
      <div className="hc-flagship-heading">
        <span className="hc-campus-badge">{c("Flagship Campus", "旗舰校区")}</span>
        <p className="hc-kicker">DC · Eastern Market</p>
      </div>
      <h2>The Yard</h2>
      <div className="hc-campus-meta">{c("Sundays 9:00 AM–12:00 PM", "周日上午 9:00–12:00")}</div>
      <p className="hc-muted">{c("Three levels of Chinese · Additional Chinese Learning Support · Grade-Level Math", "三级中文课程 · 课前课后中文辅导 · 分年级数学拓展")}</p>
      <Schedule enrolling={enrolling}/>
      <div className="hc-flagship-links">
        <Button to={campusPath("dc-the-yard")} green>{c("View Programs at The Yard", "查看 The Yard 校区课程")} →</Button>
      </div>
    </article>
    {enrolling && <p className="hc-muted hc-small">{c("Spring dates and tuition for Rockville are still to be confirmed.", "Rockville 的春季课表和学费待确认。")}</p>}
  </div>;
}
function ClassOptions({ selected }) {
  const c = useCopy();
  if (selected) {
    return <div className="hc-personal">
      <div className="hc-wrap hc-online-choices" id="personalized-programs">
        {selected.items.map(item => <Link className="hc-panel hc-online-choice" key={item.id}
          to={applicationPath(item.id)} aria-label={c("Enroll in " + item.title, "报名" + item.zh)}>
          <h2>{c(item.title, item.zh)}</h2>
          <p>{c(item.detail, item.detailZh)}</p>
          <span className="hc-button hc-green">{c("Enroll", "报名")} →</span>
        </Link>)}
      </div>
    </div>;
  }
  return <div className="hc-personal">
    <div className="hc-wrap">
      <div className="hc-personal-grid" id="personalized-programs">
        {personalized.map(group => <section id={group.id} key={group.id}
          className="hc-panel hc-personal-card" aria-label={c(group.title, group.zh)}>
          <h2>{c(group.title, group.zh)}</h2>
          {group.items.map(item => <div className="hc-personal-item" key={item.id}>
            <h3>{c(item.title, item.zh)}</h3>
            <p>{c(item.detail, item.detailZh)}</p>
            <Link className="hc-text-link" to={trialPath(item.id)}>
              {c("Request a Free Trial", "申请免费试听")} →
            </Link>
          </div>)}
        </section>)}
      </div>
      <div className="hc-enroll-link">
        <Button to="/Enroll/Personalized" green>
          {c("View Tuition & Enrollment Options", "查看学费与报名选项")}
        </Button>
        <p className="hc-muted hc-small">{c("See the current session packages, payment options and schedule information.", "查看最新课时套餐、付款方式与时间安排。")}</p>
      </div>
    </div>
  </div>;
}
function FAQList({ detail = false }) {
  const c = useCopy();
  return <section className="hc-faq">
    <div className={"hc-wrap hc-faq-grid" + (detail ? " hc-all-faq" : "")}>
      {!detail && <div>
        <p className="hc-kicker">FAQ</p>
        <SectionTitle title={c("Questions, answered", "家长常问")}/>
        <Link className="hc-text-link" to="/faq">{c("View All Questions", "查看所有问题")} →</Link>
      </div>}
      <div className="hc-questions">
        {(detail ? faqs : homeFaqs).map(item => (
          <details key={item.q}>
            <summary>{c(item.q, item.qZh)}<span aria-hidden="true"></span></summary>
            <p>{c(item.a, item.aZh)}</p>
            {item.options && <ul className="hc-faq-options">
              {item.options.map(option => (
                <li key={option.label}>
                  <strong>{c(option.label + ":", option.labelZh + "：")}</strong>{" "}
                  {c(option.text, option.textZh)}
                </li>
              ))}
            </ul>}
            {item.placement && <PlacementLink faq/>}
          </details>
        ))}
        {detail && <Link className="hc-text-link" to="/Terms">{c("Read the program terms", "查看课程条款")} →</Link>}
      </div>
    </div>
  </section>;
}
function Invite({home = false}) {
  const trial = useCampusTrialPath();
  const c = useCopy();
  const clauses = home
    ? ["从一间课堂，", "到一个不断成长的语言文化社区。"]
    : ["因为教育，我们相遇。", "因为同行，我们成长。"];
  const tagline = clauses.map(clause => (
    <span className="hc-invite-clause" key={clause}>
      {clause.split(/([，。])/).map((part, index) =>
        part === "，" || part === "。"
          ? <span key={index} className="hc-sc-punct" lang="zh-CN">{part}</span>
          : part
      )}
    </span>
  ));
  return <section className="hc-invite"><div className="hc-wrap">
    <SectionTitle
      title={c("Start with a free trial class.", "从一节免费试听课开始。")}
      subtitle={c("Meet our teachers and find the right program for your child.", "认识我们的老师，为孩子寻找合适的课程。")}
      zh={tagline}
      center
    />
    <Button to={trial}>{c("New to Hello Chinese? Book a Free Trial", "初次了解你好中文？预约免费试听")} →</Button>
  </div></section>;
}
function HomeLocations() {
  const c = useCopy();
  return <section className="hc-wrap hc-home-locations" aria-labelledby="hc-locations-heading">
    <div className="hc-home-locations-head">
      <h2 id="hc-locations-heading">{c("Find a Class Near You", "查找附近的课程")}</h2>
      <Link className="hc-text-link" to="/programs" state={{returnAnchor: "hc-locations-heading"}}>{c("More Details", "更多详情")} →</Link>
    </div>
    <p className="hc-home-locations-sub">{c("Explore our Chinese learning programs across the DC area.", "了解我们在大华盛顿地区开设的中文课程。")}</p>
    <div className="hc-home-locations-grid">
      {campuses.map(campus => <Link className="hc-home-location" key={campus.id}
        id={"home-" + campus.id} to={campusPath(campus.id)} state={{returnAnchor: "home-" + campus.id}}>
        <img src={"/assets/" + campus.image} loading="lazy" alt=""/>
        {campus.flagship && <span className="hc-campus-badge">
          {c("Flagship Campus", "旗舰校区")} <span>{campus.name}</span>
        </span>}
        <span className="hc-home-location-name">{campus.locationTitle}</span>
      </Link>)}
    </div>
  </section>;
}

export function SiteHome() {
  const { hash, search } = useLocation();
  if (hash === "#weekend-programs") {
    return <Navigate replace to={{ pathname: "/programs/weekend", search, hash }}/>;
  }
  return <><Hero/><PlacementCard/><HomeLocations/><WhatWeOffer/><InOurClassroom/><FAQList/><Invite home/></>;
}
function PageHeader({ title, subtitle, eyebrow, crumbs = [], crumbLabel = title, children }) {
  const c = useCopy();
  return <div className="hc-page-heading"><div className="hc-wrap"><nav className="hc-crumb" aria-label={c("Breadcrumb", "当前位置")}><Link to="/">{c("Home", "首页")}</Link>{crumbs.map(([label,to]) => <span key={to}> / <Link to={to}>{label}</Link></span>)}<span> / {crumbLabel}</span></nav>
    {eyebrow && <span className="hc-kicker">{eyebrow}</span>}
    <h1>{title}</h1>
    {subtitle && <p>{subtitle}</p>}
    {children}
  </div></div>;
}
export function SitePrograms() {
  const c = useCopy();
  return <>
    <PageHeader title={c("Our Learning Programs", "我们的课程")} crumbLabel={c("Programs", "课程")} subtitle={c("Find the right way for your child to learn.", "找到适合孩子的学习方式。")}/>
    <div className="hc-wrap hc-program-options">
      <article className="hc-panel">
        <h2>{c("Weekend Programs", "周末课程")}</h2>
        <p>{c("Explore our flagship campus and three other locations.", "探索旗舰教学点与其他三个教学点。")}</p>
        <Button to={locationPath} green>{c("Find Your Location", "查找教学点")} →</Button>
      </article>
      {personalized.map(group => <article className="hc-panel" key={group.id}>
        <h2>{c(group.title, group.zh)}</h2>
        <p>{c(group.intro, group.introZh)}</p>
        <Button to={classPath(group)} green>{c("Learn More", "了解更多")} →</Button>
      </article>)}
    </div>
    <Invite/>
  </>;
}
export function SiteWeekend() {
  const c = useCopy();
  return <>
    <section id="weekend-programs" className="hc-weekend-offer">
      <PageHeader
        crumbs={[[c("Programs","课程"),"/programs"]]}
        crumbLabel={c("Weekend Programs", "周末课程")}
        title={c(
          <>Find a Location <span className="hc-keep">Near You <span className="hc-title-dashes">--</span></span> <span className="hc-program-name">Weekend Chinese Learning Programs</span></>,
          <>查找附近的教学点<span className="hc-program-name">周末学习项目</span></>
        )}
      />
      <Locations/>
    </section>
    <Invite/>
  </>;
}
function SaturdayClass({ course }) {
  const c = useCopy();
  return <>
    <h2>{c(course.title, course.titleZh)}</h2>
    <p>{c(course.intro, course.introZh)}</p>
    <dl className="hc-course-facts">
      <div>
        <dt>{c(course.frequency, course.frequencyZh)}</dt>
        <dd>
          <span>{c(course.day, course.dayZh)}</span>
          <span>{c(course.time, course.timeZh)}</span>
        </dd>
      </div>
      <div>
        <dt>{c("Tuition per child", "每位学员学费")}</dt>
        <dd>
          <span><strong>${course.single}</strong>{c(" per class", " / 节")}</span>
          <span><strong>${course.pack}</strong>{c(" for 10 classes", " / 10 节")}</span>
        </dd>
      </div>
    </dl>
  </>;
}

export function SiteCampus() {
  const enrolling = useSundayEnrollmentOpen();
  const { campusId } = useParams();
  const c = useCopy();
  const campus = campuses.find(x => x.id === campusId);
  const crumbs = [[c("Programs","课程"),"/programs"],[c("Weekend","周末课程"),"/programs/weekend"]];
  if (!campus) return <><PageHeader title={c("Location not found", "未找到教学点")} crumbs={crumbs}/><Locations/></>;
  const photo = <img src={"/assets/" + campus.image} alt={c(campus.imageAlt, campus.imageAltZh)}
    className="hc-campus-image"/>;
  if (campus.flagship) return <>
    <div className="hc-wrap hc-yard-intro">
      <PageHeader title="The Yard · DC Eastern Market" crumbs={crumbs}
        subtitle={c("Sundays 9:00 AM–12:00 PM · Eastern Market", "周日上午 9:00–12:00 · Eastern Market")}>
        {enrolling ? <>
          <Button to="/Enroll/Sunday">{c("Sunday Program Enrollment", "周日课程报名")}</Button>
          <p className="hc-yard-term">{c("Spring 2027 · Class dates, tuition and payment plans", "2027 春季 · 上课日期、学费与付款方案")}</p>
        </> : <p className="hc-yard-term">{c("Sunday enrollment is closed. ", "本学期周日课程报名已结束。")}
          <Link to="/programs">{c("Explore other programs", "查看其他课程")} →</Link>
        </p>}
      </PageHeader>
      {photo}
    </div>
    <div className="hc-wrap hc-campus-detail hc-yard-detail">
      <article className="hc-panel">
        <PlacementLink yard/>
        <h2>{c("Sunday Programs", "周日课程")}</h2>
        <Schedule detail enrolling={enrolling}/>
      </article>
      <img className="hc-campus-image hc-campus-secondary" src="/assets/hc-yard-neighborhood.webp"
        alt={c("An aerial architectural rendering of the Eastern Market neighborhood", "Eastern Market 社区鸟瞰建筑效果图")}
        loading="lazy"/>
    </div>
    <Invite/>
  </>;
  const place = campus.region ? campus.place + ", " + campus.region : campus.place;
  const course = saturdayClasses[campus.id];
  return <>
    <div className={course ? "hc-saturday-campus" : undefined}>
      <PageHeader title={campus.name} crumbs={crumbs} subtitle={c(place, campus.placeZh)}>
        {campus.note && <p className="hc-campus-note">{c(campus.note, campus.noteZh)}</p>}
      </PageHeader>
      <div className="hc-wrap hc-campus-detail">
        <article className="hc-panel">
          {course ? <SaturdayClass course={course}/> : <>
            <h2>{c("Chinese Classes", "中文课程")}</h2>
            <p>{c("We’ll email you when dates and tuition are available.", "课表和学费确定后，我们会通过邮件联系您。")}</p>
          </>}
          <div className="hc-campus-actions">
            <Button to={campusPath(campus.id) + "/apply"}>{c("Enrollment for Classes", "课程报名")} →</Button>
            <Button to={trialPath(campus.id)} outline>{c("Request a Free Trial", "申请免费试听")}</Button>
          </div>
        </article>
        <div className="hc-campus-gallery">{photo}</div>
      </div>
    </div>
    <Invite/>
  </>;
}
export function SitePersonalized() {
  const c = useCopy();
  const selected = useClassGroup();
  return <>
    <div id={selected?.id}>
      <PageHeader title={selected ? c(selected.title, selected.zh) : c("Online & In-Person Classes", "线上与线下课程")}
        crumbs={[[c("Programs","课程"),"/programs"]]} subtitle={selected && c(selected.intro, selected.introZh)}/>
      <ClassOptions selected={selected}/>
    </div>
    <Invite/>
  </>;
}
const learningIcons = {
  "step-in": <path d="M12 41h24M24 41v-9c0-7-3-10-9-13M23 28C13 30 6 24 5 13c10-1 17 4 18 15ZM24 32c0-9 4-14 10-18M25 23C24 13 30 6 43 6c-1 12-7 18-18 17Z"/>,
  "step-up": <path d="M24 43V20M24 20C17 14 18 8 24 3c6 5 7 11 0 17ZM24 28C13 28 8 23 7 14c9 0 15 4 17 14ZM24 28c11 0 16-5 17-14-9 0-15 4-17 14ZM24 39C13 40 7 36 4 28c10-2 17 3 20 11ZM24 39c11 1 17-3 20-11-10-2-17 3-20 11Z"/>,
  "step-beyond": <path d="M2 18 24 7l22 11-22 11L2 18Zm9 5v10c8 7 18 7 26 0V23M24 18l18 6v9m0 0-2 6h4l-2-6Z"/>,
};

function LearningPathway() {
  const c = useCopy();
  return <section id="yct-hsk-pathway" className="hc-learning-path" aria-labelledby="hc-learning-title">
    <div className="hc-wrap">
      <h2 id="hc-learning-title">{c("A Clear Chinese Learning Pathway at Hello Chinese", "你好中文课程进阶路径")}</h2>
      <p className="hc-learning-intro">{c(
        "Our programs guide students from their first steps in Chinese to advanced language proficiency, with clear learning goals and meaningful milestones along the way.",
        "从初识中文到熟练运用，我们为孩子每个阶段的学习设定清晰的目标，让他们看见自己的进步。"
      )}</p>
      <div className="hc-learning-stages">
        {learningStages.map((stage, index) => <Fragment key={stage.id}>
          {index > 0 && <svg className="hc-learning-arrow" viewBox="0 0 28 28" aria-hidden="true">
            <path d="M3 14h21m-8-8 8 8-8 8"/>
          </svg>}
          <article>
            <header>
              <svg className="hc-learning-icon" viewBox="0 0 48 48" aria-hidden="true">{learningIcons[stage.id]}</svg>
              <h3>{stage.name} {c("Program", "课程")}</h3>
              <p>{c(stage.goal, stage.goalZh)}</p>
            </header>
            <p>{c(stage.detail, stage.detailZh)}</p>
            {stage.id === "step-beyond" && <p className="hc-learning-steps">
              <span>{c("YCT Level 4", "YCT 四级")}</span> → <span>{c("HSK Levels 1–9", "HSK 一至九级")}</span> → <span>{c("AP Chinese", "AP 中文")}</span>
            </p>}
          </article>
        </Fragment>)}
      </div>
      <p className="hc-learning-note">{c(
        "Program placement is based on each student's Chinese proficiency and individual learning needs.",
        "我们会根据每位学生的中文水平和个人学习需要安排合适的课程。"
      )}</p>
      <Link className="hc-button hc-green" to="/yct-hsk" state={{ returnAnchor: "yct-hsk-pathway" }}>
        {c("Learn More About YCT & HSK", "了解更多 YCT 与 HSK 考试信息")} →
      </Link>
    </div>
  </section>;
}

export function SiteWhy() {
  const c = useCopy();
  return <>
    <section className="hc-why">
      <PageHeader
        crumbLabel={c("Why Hello Chinese", "为什么选择你好中文")}
        eyebrow={c("WHY HELLO CHINESE", "为什么选择你好中文")}
        title={c("What Makes Us Different", "我们的教学特色")}
      />
      <InOurClassroom detail/>
    </section>
    <LearningPathway/>
    <Invite/>
  </>;
}
export function SiteFAQ() {
  const c = useCopy();
  return <><PageHeader title={c("Frequently Asked Questions", "家长常问")}/><FAQList detail/><Invite/></>;
}
export function SiteAbout() {
  const c = useCopy();
  return <>
    <PageHeader title={c("About Us", "关于我们")} subtitle="Hello Chinese · 你好中文"/>
    <section className="hc-wrap hc-about-story">
      <div><SectionTitle title={c("It Starts with Ni Hao", "从你好开始")} />
        <p>{c("Hello Chinese began in Washington, DC, founded by two educators with experience in Chinese language classrooms and cross-cultural education. We believe language is more than a subject—it is a bridge to the world.", "你好中文始于美国华盛顿特区，由两位一线中文教育者共同创建。我们长期深耕美国语言教育与跨文化交流领域，相信语言不仅是一门学科，更是一座连接世界的桥梁。")}</p>
        <p>{c("From our first Chinese class on a lawn to a structured language learning program, we have stayed committed to student-centered education and approaches that meet the needs of second-language learners.", "从最初一片草坪上的中文课堂，到如今的系统化语言教育项目，我们始终坚持以学生为中心，探索更适合第二语言学习者的学习方式。")}</p>
        <p>{c("Our original curriculum brings together language learning, cultural experiences, and international learning exchanges. We help children use Chinese in authentic situations and understand the diversity of the world through local cultural experiences.", "我们以自主研发课程教材为基础，融合语言学习、文化活动体验与国际游学交流，让孩子在真实场景中学习语言，在本土文化体验中理解世界的多样性。")}</p>
        <p>{c("Through language, culture, and innovative education, we hope to serve more families in the United States and China with meaningful, caring learning experiences—starting with a simple “Ni Hao.”", "未来，我们希望通过语言、文化与创新教育赋能更多中美家庭，为学生提供高质量、有温度的语言学习体验，让孩子们从一句“你好”开始，与更大的世界相见。")}</p>
      </div>
      <div className="hc-about-art hc-story-art">
        <img
          src="/assets/hc-founders-outdoors.webp"
          srcSet="/assets/hc-founders-outdoors-810.webp 810w, /assets/hc-founders-outdoors.webp 2168w"
          sizes="(max-width: 850px) min(100vw - 34px, 620px), min(46vw, 560px)"
          width="2168" height="1452"
          alt={c("The founders of Hello Chinese lead a lesson with hand gestures as children sit with them on blankets outdoors", "你好中文的两位创办人和孩子们围坐在草地上的毯子上，边做手势边上中文课")}
        />
      </div>
    </section>
    <section className="hc-about-values"><div className="hc-wrap hc-values-grid">
      <div className="hc-about-art hc-values-art"><img src="/assets/hc-about-values.webp" alt={c("Watercolor illustration of three children learning together", "三个孩子一起学习的水彩插画")}/></div>
      <div><SectionTitle title={c("What Do We Believe?", "我们相信什么？")} subtitle={c("Every kind of education begins with a belief.", "每一种教育，都始于一种相信。")}/><div className="hc-values-list">{values.map(item => <article key={item.title}><h3>{c(item.title,item.zh)}</h3><p>{c(item.detail,item.detailZh)}</p></article>)}</div></div>
    </div></section>
    <Invite/>
  </>;
}
export function SiteTrial() {
  const c = useCopy();
  return <><PageHeader title={c("Book a Free Trial", "预约免费试听")} subtitle={c("Choose your program or location and tell us about your child.", "选择课程或教学点，并告诉我们孩子的情况。")}/><section className="hc-wrap hc-trial-section"><UnifiedTrialForm/></section></>;
}

export function SiteCelebration() {
  const c = useCopy();
  return <>
    <PageHeader title={c("Lunar New Year Celebration", "羊年春节庆祝活动")}
      crumbs={[[c("Cultural Events","文化活动"), "/#cultural-events"]]}
      subtitle={c("Sunday, February 7, 2027 · The Yard, Eastern Market, Washington, DC",
        "2027 年 2 月 7 日（周日） · The Yard，华盛顿特区 Eastern Market")}/>
    <LunarNewYearForm/>
  </>;
}
