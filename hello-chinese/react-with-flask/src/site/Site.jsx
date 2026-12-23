import { Link, NavLink, Outlet, useParams } from "react-router-dom";
import logo from "../assets/logo-panda.png";
import cover from "../assets/enroll-hero.png";
import { useLanguage } from "../i18n/LanguageContext";
import { campuses, levels, personalized, reasons, faqs, programPlacement, tutoring, mathProgram, assessmentContent, values } from "./siteData";
import { UnifiedTrialForm } from "./UnifiedTrialForm";
import "../styles/variables.css";
import "../components/NavBar.css";
import "./site.css";

const useCopy = () => {
  const { lang } = useLanguage();
  return (en, zh) => lang === "zh" ? zh || en : en;
};
const campusPath = (id) => "/programs/weekend/" + id;
const trialPath = (id) => "/free-trial" + (id ? "?program=" + encodeURIComponent(id) : "");
function Button({ to, children, outline = false, green = false }) {
  return <Link to={to} className={"hc-button" + (outline ? " hc-outline" : green ? " hc-green" : "")}>{children}</Link>;
}
function Header() {
  const { lang, toggleLang, t } = useLanguage();
  const c = useCopy();
  return <header className="hc-header">
    <div className="hc-season">{c("SPRING 2027 ENROLLMENT · AGES 3–12", "2027 春季课程 · 3–12 岁")}</div>
    <div className="hc-header-main hc-wrap">
      <Link to="/" className="navbar__brand">
        <img className="navbar__logo" src={logo} alt="Hello Chinese" />
        <span className="navbar__brand-text"><span className="navbar__brand-name">Hello Chinese</span><span className="navbar__brand-sub">{t("nav.brandSub")}</span></span>
      </Link>
      <nav className="hc-nav" aria-label={c("Main navigation", "主导航")}><div className="hc-nav-links">
        <NavLink to="/programs">{c("Our Programs", "我们的课程")}</NavLink>
        <NavLink to="/why-hello-chinese">{c("Why Hello Chinese", "选择你好中文")}</NavLink>
        <NavLink to="/faq">{c("Parents FAQ", "家长常见问题")}</NavLink>
        <NavLink to="/about-us">{c("About Us", "关于我们")}</NavLink>
        <Button to="/free-trial">{c("Book Free Trial", "预约免费试听")}</Button>
      </div></nav>
      <button type="button" className="navbar__lang" onClick={toggleLang} aria-label={c("Switch to Chinese", "切换至英文")}>{lang === "en" ? "中文" : "EN"}</button>
    </div>
  </header>;
}
function Footer() {
  const c = useCopy();
  return <><footer className="hc-footer"><div className="hc-wrap"><Link to="/" className="hc-footer-brand">Hello Chinese</Link><nav><Link to="/programs">{c("Our Programs", "我们的课程")}</Link><Link to="/why-hello-chinese">{c("Why Hello Chinese", "选择你好中文")}</Link><Link to="/faq">{c("Parents FAQ", "家长常见问题")}</Link><Link to="/about-us">{c("About Us", "关于我们")}</Link><Link to="/Terms">{c("Terms", "条款")}</Link></nav><a href="mailto:hello.nihao.chinese@gmail.com">hello.nihao.chinese@gmail.com</a></div></footer><div className="hc-mobile-actions"><Button to="/programs" outline>{c("Find a Class", "查找课程")}</Button><Button to="/free-trial">{c("Free Trial", "免费试听")}</Button></div></>;
}
export function SiteLayout() {
  return <div className="hc-site" style={{ "--hc-cover": `url("${cover}")` }}><a className="hc-skip" href="#hc-main">Skip to content</a><Header/><main id="hc-main"><Outlet/></main><Footer/></div>;
}
function SectionTitle({ title, subtitle, zh, center }) {
  return <div className={"hc-section-title" + (center ? " hc-center" : "")}><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}{zh && <p className="hc-kai" lang="zh">{zh}</p>}</div>;
}
function Hero() {
  const c = useCopy();
  return <section className="hc-hero"><div className="hc-hero-copy">
    <span className="hc-kicker">{c("WEEKEND PROGRAMS · DC AREA", "周末课程 · 华盛顿地区")}</span>
    <h1>{c(<>Meet the World<br/>Through Chinese</>, "从你好开始，与世界相见")}</h1>
    <p className="hc-slogan hc-kai" lang="zh">从<span>你好</span>开始，与<span>世界</span>相见</p>
    <p className="hc-hero-sub">{c("Join us at our flagship weekend campus at The Yard, or explore our other locations.", "欢迎来到我们的周末旗舰教学点 The Yard，或探索其他教学点。")}</p>
    <Button to="/free-trial">{c("Book a Free Trial", "预约免费试听")} →</Button>
  </div><div className="hc-hero-photo"><img src="/assets/hc-ink-green-hero.png" alt={c("Three children in red Hello Chinese shirts learning together", "三位身穿你好中文红色校服的孩子一起学习")} /></div></section>;
}
function Schedule({ detail = false }) {
  const c = useCopy();
  return <div className="hc-schedule">{levels.map(item => <div className="hc-schedule-row" key={item.name}><div><strong>{c(item.name, item.nameZh)}</strong>{detail && <p>{c(item.description, item.zh)}</p>}</div><time>{item.time}</time></div>)}</div>;
}
function Locations() {
  const c = useCopy();
  return <section className="hc-locations hc-wrap" aria-label={c("Weekend Programs", "周末课程")}>
    <article className="hc-panel hc-flagship"><p className="hc-kicker">{c("FLAGSHIP · SPRING 2027", "旗舰教学点 · 2027 春季")}</p><h2>DC East Market (The Yard)</h2>
      <div className="hc-campus-meta">{c("Eastern Market · Sundays 9:00 AM–12:00 PM", "Eastern Market · 周日上午 9:00–12:00")}</div>
      <p className="hc-muted">{c("Three levels of Chinese · Additional Chinese Learning Support · Grade-Level Math", "三级中文课程 · 课前课后中文辅导 · 分年级数学拓展")}</p>
      <Schedule/><div className="hc-flagship-links"><Button to={campusPath("dc-the-yard")} green>{c("View The Yard Programs", "查看 The Yard 课程")} →</Button><Link to={trialPath("dc-the-yard")} className="hc-trial-text">{c("New here? Book a Free Trial", "初次了解？预约免费试听")}</Link></div>
    </article>
    <article className="hc-panel hc-other"><h2>{c("Other Locations", "其他教学点")}</h2>{campuses.slice(1).map(campus => <div className="hc-location-row" key={campus.id}><h3>{campus.name}</h3><Button to={campusPath(campus.id)} outline>{c("Learn More", "了解更多")} →</Button></div>)}<p className="hc-muted hc-small">{c("Spring schedules & enrollment details to be confirmed.", "春季课表及报名信息待确认。")}</p></article>
  </section>;
}
function Personalized({ detail = false }) {
  const c = useCopy();
  return <section className="hc-personal"><div className="hc-wrap">
    {!detail && <SectionTitle title={c("Personalized Programs", "个性化课程")} subtitle={c("Learn at your child’s pace", "尊重每个孩子的学习节奏")} zh="因材施教，循序渐进" center/>}
    <div className="hc-personal-grid">{personalized.map(group => <article className="hc-panel hc-personal-card" key={group.tag}><p className="hc-kicker">{c(group.tag, group.tagZh)}</p><h3>{c(group.title, group.zh)}</h3>{group.subtitle && <p className="hc-muted">{c(group.subtitle, group.subtitleZh)}</p>}{group.items.map(item => <div className="hc-personal-item" key={item.id}><div><h4>{c(item.title, item.zh)}</h4><p>{c(item.detail, item.detailZh)}</p>{detail && <Link className="hc-text-link" to={trialPath(item.id)}>{c("Request a Free Trial", "申请免费试听")} →</Link>}</div></div>)}{!detail && <Link className="hc-text-link" to="/programs/personalized">{c("Learn More", "了解更多")} →</Link>}</article>)}</div>
    {detail && <div className="hc-enroll-link"><Button to="/Enroll/Personalized" green>{c("View Tuition & Enrollment Options", "查看学费与报名选项")}</Button><p className="hc-muted hc-small">{c("See the current session packages, payment options and schedule information.", "查看最新课时套餐、付款方式与时间安排。")}</p></div>}
  </div></section>;
}
function Why({ detail = false }) {
  const c = useCopy();
  return <section className="hc-why hc-wrap"><div className="hc-section-heading"><SectionTitle title={c("Why Hello Chinese", "为什么选择你好中文")} subtitle={c("What your child gains here", "孩子在这里，获得什么")} zh="孩子在这里，获得什么"/>{!detail && <Link className="hc-text-link" to="/why-hello-chinese">{c("Explore Our Approach", "了解教学理念")} →</Link>}</div><div className="hc-reasons">{reasons.map((item, i) => <article key={item.title}><span className="hc-reason-symbol hc-kai" aria-hidden="true">{["壹","贰","叁"][i]}</span><h3>{c(item.title, item.zh)}</h3><p>{c(item.detail, item.detailZh)}</p></article>)}</div></section>;
}
function FAQList({ detail = false }) {
  const c = useCopy();
  return <section className="hc-faq"><div className={"hc-wrap hc-faq-grid" + (detail ? " hc-all-faq" : "")}>{!detail && <div><p className="hc-kicker">FAQ</p><SectionTitle title={c("Questions, answered", "家长常问")} subtitle="Frequently Asked Questions" zh="家长常问"/><Link className="hc-text-link" to="/faq">{c("View All FAQs", "查看所有问题")} →</Link></div>}<div className="hc-questions">{faqs.slice(0, detail ? faqs.length : 4).map(item => <details key={item.q}><summary>{c(item.q, item.qZh)}<span aria-hidden="true"></span></summary><p>{c(item.a, item.aZh)}</p></details>)}{detail && <Link className="hc-text-link" to="/Terms">{c("Read the program terms", "查看课程条款")} →</Link>}</div></div></section>;
}
function Invite() {
  const c = useCopy();
  return <section className="hc-invite"><div className="hc-wrap"><SectionTitle title={c("Start with a free trial class.", "从一节免费试听课开始。")} subtitle={c("Meet our teachers and find the right program for your child.", "认识我们的老师，为孩子寻找合适的课程。")} zh="因为教育，我们相遇。因为同行，我们成长。" center/><Button to="/free-trial">{c("Book a Free Trial", "预约免费试听")} →</Button></div></section>;
}
export function SiteHome() {return <><Hero/><Locations/><Personalized/><Why/><FAQList/><Invite/></>;}
function PageHeader({ title, subtitle, crumbs = [] }) {
  const c = useCopy();
  return <div className="hc-page-heading"><div className="hc-wrap"><nav className="hc-crumb" aria-label={c("Breadcrumb", "当前位置")}><Link to="/">{c("Home", "首页")}</Link>{crumbs.map(([label,to]) => <span key={to}> / <Link to={to}>{label}</Link></span>)}<span> / {title}</span></nav><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div></div>;
}
export function SitePrograms() {
  const c = useCopy();
  return <><PageHeader title={c("Programs", "课程")} subtitle={c("Find the right way for your child to learn.", "找到适合孩子的学习方式。")}/><div className="hc-wrap hc-program-options"><article className="hc-panel"><h2>{c("Weekend Programs", "周末课程")}</h2><p>{c("Explore our flagship campus and three other locations.", "探索旗舰教学点与其他三个教学点。")}</p><Button to="/programs/weekend" green>{c("Find a Class", "查找课程")} →</Button></article><article className="hc-panel"><h2>{c("Personalized Programs", "个性化课程")}</h2><p>{c("Online Chinese classes and in-person private Chinese or math.", "线上中文课程及线下一对一中文、数学课程。")}</p><Button to="/programs/personalized" green>{c("Learn More", "了解更多")} →</Button></article></div><Locations/><Personalized/><Invite/></>;
}
export function SiteWeekend() {
  const c = useCopy();
  return <><PageHeader title={c("Weekend Programs", "周末课程")} crumbs={[[c("Programs","课程"),"/programs"]]} subtitle={c("Chinese learning in your community.", "在社区中快乐学习中文。")}/><Locations/><Invite/></>;
}
export function SiteCampus() {
  const { campusId } = useParams();
  const c = useCopy();
  const campus = campuses.find(x => x.id === campusId);
  const crumbs = [[c("Programs","课程"),"/programs"],[c("Weekend","周末课程"),"/programs/weekend"]];
  if (!campus) return <><PageHeader title={c("Location not found", "未找到教学点")} crumbs={crumbs}/><Locations/></>;
  return <><PageHeader title={campus.name} crumbs={crumbs} subtitle={campus.flagship ? c("Sundays 9:00 AM–12:00 PM · Eastern Market", "周日上午 9:00–12:00 · Eastern Market") : c("Small-group Chinese learning.", "中文小组学习。")}/><div className="hc-wrap hc-campus-detail"><article className="hc-panel"><h2>{campus.flagship ? c("Sunday Programs", "周日课程") : c("Chinese Classes", "中文课程")}</h2>{campus.flagship ? <><Schedule detail/><h3>{c("Pre- & After-Class Tutoring Support", "课前与课后中文辅导")}</h3><p>{c(tutoring.en,tutoring.zh)}</p><h3>{c("Math Enrichment", "数学拓展")}</h3><p>{c("K–1 · Grades 2–3 · Grades 4–5", "K–1 年级 · 2–3 年级 · 4–5 年级")}</p><p>{c(mathProgram.en,mathProgram.zh)}</p></> : <p>{c("Contact us to discuss your child’s needs and learn about this location.", "请联系我们了解该教学点及适合孩子的课程。")}</p>}{campus.flagship ? <><p className="hc-notice">{c("View our Spring 2027 Sunday enrollment options for class dates, tuition, and payment plans.", "请查看 2027 春季周日课程报名选项，了解开课日期、学费及付款方式。")}</p><div className="hc-flagship-links"><Button to="/Enroll/Sunday">{c("Sunday Program Enrollment", "周日课程报名")}</Button><Button to={trialPath("dc-the-yard")} outline>{c("Book Free Trial", "预约免费试听")}</Button></div></> : <><p className="hc-notice">{c("Spring dates, tuition, and enrollment details are to be confirmed.", "春季开课日期、学费与报名信息待确认。")}</p><Button to={trialPath(campus.id)}>{c("Request a Free Trial", "申请免费试听")} →</Button></>}</article><img src="/assets/hc-ink-green-hero.png" alt="" className="hc-campus-image"/></div><Invite/></>;
}
export function SitePersonalized() {
  const c = useCopy();
  return <><PageHeader title={c("Personalized Programs", "个性化课程")} crumbs={[[c("Programs","课程"),"/programs"]]} subtitle={c("Learn at your child’s pace.", "因材施教，循序渐进。")}/><Personalized detail/><Invite/></>;
}
function LearningPathway() {
  const c = useCopy();
  return <section className="hc-wrap hc-pathway">
    <SectionTitle title={c("Our Chinese Program Structure", "我们的中文课程体系")} subtitle={c(programPlacement.en,programPlacement.zh)} />
    <div className="hc-learning-grid">{levels.slice(0,3).map(item => <article key={item.name} className="hc-panel hc-level-card"><h3>{item.name}</h3><p className="hc-level-time">{item.time}</p><p>{c(item.description,item.zh)}</p></article>)}</div>
    <div className="hc-support-grid">
      <article className="hc-panel"><h3>{c("Pre- & After-Class Tutoring Support", "课前与课后中文辅导")}</h3><p>{c(tutoring.en,tutoring.zh)}</p></article>
      <article className="hc-panel"><h3>{c("Our Math Program", "我们的数学课程")}</h3><p className="hc-level-time">{levels[3].time}</p><div className="hc-grade-groups"><span>K–1</span><span>{c("Grades 2–3","2–3 年级")}</span><span>{c("Grades 4–5","4–5 年级")}</span></div><p>{c(mathProgram.en,mathProgram.zh)}</p></article>
    </div>
  </section>;
}
function Assessments() {
  const c = useCopy();
  return <section className="hc-assessments"><div className="hc-wrap">
    <SectionTitle title={c("YCT & HSK: A Long-Term Learning Path", "YCT 与 HSK：长期中文学习路径")} subtitle={c("We help students prepare for and participate in YCT and HSK examinations when they are ready, with meaningful goals at each stage of learning.", "我们根据孩子的学习进度，帮助学生准备并参加 YCT 和 HSK 考试，让每个阶段的学习都有明确目标。")} />
    <div className="hc-assessment-grid">{assessmentContent.map(item => <article className="hc-panel" key={item.title}><h3>{c(item.title,item.zh)}</h3><p>{c(item.detail,item.detailZh)}</p><p className="hc-assessment-goal">{c(item.goal,item.goalZh)}</p></article>)}</div>
    <h3 className="hc-roadmap-heading">{c("A possible progression", "参考成长路径")}</h3>
    <ol className="hc-roadmap"><li>{c("Build language foundations & explore YCT", "打好中文基础，逐步准备 YCT")}</li><li>{c("Develop literacy & transition toward HSK", "提升读写能力，逐步过渡至 HSK")}</li><li>{c("Advance Chinese proficiency & prepare for future AP Chinese opportunities", "深化中文能力，为未来 AP 中文学习做好准备")}</li></ol>
    <p className="hc-muted hc-small">{c("Exam participation and progression depend on each learner’s readiness; this is not a fixed age-based sequence.", "考试参与和进阶安排以孩子的实际能力与准备情况为准，并非固定的年龄分段。")}</p>
  </div></section>;
}
export function SiteWhy() {
  const c = useCopy();
  return <><PageHeader title={c("Why Hello Chinese", "为什么选择你好中文")}/><Why detail/><LearningPathway/><Assessments/><Invite/></>;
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
      <div className="hc-about-art hc-story-art"><img src="/assets/hc-about-story.webp" alt={c("Watercolor brand illustration of the two Hello Chinese founders holding a red banner", "你好中文两位创办人的水彩品牌插画")}/></div>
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
