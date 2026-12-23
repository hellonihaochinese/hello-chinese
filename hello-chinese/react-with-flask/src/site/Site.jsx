import { useState } from "react";
import { Link, NavLink, Outlet, useParams, useSearchParams } from "react-router-dom";
import logo from "../assets/logo-panda.png";
import cover from "../assets/enroll-hero.png";
import { useLanguage } from "../i18n/LanguageContext";
import { apiRequest } from "../api/client";
import { campuses, levels, personalized, reasons, faqs } from "./siteData";
import "../styles/variables.css";
import "../components/NavBar.css";
import "./site.css";

const useCopy = () => {
  const { lang } = useLanguage();
  return (en, zh) => lang === "zh" ? zh || en : en;
};
const campusPath = (id) => "/programs/weekend/" + id;
const trialPath = (id) => id === "dc-the-yard" ? "/FreeTrial" : "/free-trial" + (id ? "?program=" + encodeURIComponent(id) : "");
const classes = personalized.flatMap(group => group.items);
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
  return <div className="hc-schedule">{levels.map(item => <div className="hc-schedule-row" key={item.name}><div><strong>{c(item.name, item.nameZh)}</strong><span>{c(item.ages, item.agesZh)}</span>{detail && <p>{c(item.description, item.zh)}</p>}</div><time>{item.time}</time></div>)}</div>;
}
function Locations() {
  const c = useCopy();
  return <section className="hc-locations hc-wrap" aria-label={c("Weekend Programs", "周末课程")}>
    <article className="hc-panel hc-flagship"><p className="hc-kicker">{c("FLAGSHIP · SPRING 2027", "旗舰教学点 · 2027 春季")}</p><h2>DC East Market (The Yard)</h2>
      <div className="hc-campus-meta">{c("Eastern Market · Sundays 9:00 AM–12:00 PM", "Eastern Market · 周日上午 9:00–12:00")}</div>
      <p className="hc-muted">{c("Complete graded programs · Learning Support · Math", "完整分级课程 · 学习支持 · 数学")}</p>
      <Schedule/><div className="hc-flagship-links"><Button to={campusPath("dc-the-yard")} green>{c("View The Yard Programs", "查看 The Yard 课程")} →</Button><Link to={trialPath("dc-the-yard")} className="hc-trial-text">{c("New here? Book a Free Trial", "初次了解？预约免费试听")}</Link></div>
    </article>
    <article className="hc-panel hc-other"><h2>{c("Other Locations", "其他教学点")}</h2>{campuses.slice(1).map(campus => <div className="hc-location-row" key={campus.id}><h3>{campus.name}</h3><Button to={campusPath(campus.id)} outline>{c("Learn More", "了解更多")} →</Button></div>)}<p className="hc-muted hc-small">{c("Spring schedules & enrollment details to be confirmed.", "春季课表及报名信息待确认。")}</p></article>
  </section>;
}
function Personalized({ detail = false }) {
  const c = useCopy();
  return <section className="hc-personal"><div className="hc-wrap">
    {!detail && <SectionTitle title={c("Personalized Programs", "个性化课程")} subtitle={c("Learn at your child’s pace", "尊重每个孩子的学习节奏")} zh="因材施教，循序渐进" center/>}
    <div className="hc-personal-grid">{personalized.map(group => <article className="hc-panel hc-personal-card" key={group.tag}><p className="hc-kicker">{c(group.tag, group.tagZh)}</p><h3>{c(group.title, group.zh)}</h3>{group.subtitle && <p className="hc-muted">{c(group.subtitle, group.subtitleZh)}</p>}{group.items.map(item => <div className="hc-personal-item" key={item.id}><span className="hc-symbol hc-kai" aria-hidden="true">{item.symbol}</span><div><h4>{c(item.title, item.zh)}</h4><p>{c(item.detail, item.detailZh)}</p>{detail && <Link className="hc-text-link" to={trialPath(item.id)}>{c("Request a Free Trial", "申请免费试听")} →</Link>}</div></div>)}{!detail && <Link className="hc-text-link" to="/programs/personalized">{c("Learn More", "了解更多")} →</Link>}</article>)}</div>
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
  return <><PageHeader title={campus.name} crumbs={crumbs} subtitle={campus.flagship ? c("Sundays 9:00 AM–12:00 PM · Eastern Market", "周日上午 9:00–12:00 · Eastern Market") : c("Small-group Chinese learning.", "中文小组学习。")}/><div className="hc-wrap hc-campus-detail"><article className="hc-panel"><h2>{campus.flagship ? c("Sunday Programs", "周日课程") : c("Chinese Classes", "中文课程")}</h2>{campus.flagship ? <><Schedule detail/><h3>{c("Learning Support", "学习支持")}</h3><p>{c("Contact us about learning support options for your child.", "请联系我们了解适合孩子的学习支持。")}</p></> : <p>{c("Contact us to discuss your child’s needs and learn about this location.", "请联系我们了解该教学点及适合孩子的课程。")}</p>}{campus.flagship ? <><p className="hc-notice">{c("View our Spring 2027 Sunday enrollment options for class dates, tuition, and payment plans.", "请查看 2027 春季周日课程报名选项，了解开课日期、学费及付款方式。")}</p><div className="hc-flagship-links"><Button to="/Enroll/Sunday">{c("Sunday Program Enrollment", "周日课程报名")}</Button><Button to="/FreeTrial" outline>{c("Book Free Trial", "预约免费试听")}</Button></div></> : <><p className="hc-notice">{c("Spring dates, tuition, and enrollment details are to be confirmed.", "春季开课日期、学费与报名信息待确认。")}</p><Button to={trialPath(campus.id)}>{c("Request a Free Trial", "申请免费试听")} →</Button></>}</article><img src="/assets/hc-ink-green-hero.png" alt="" className="hc-campus-image"/></div><Invite/></>;
}
export function SitePersonalized() {
  const c = useCopy();
  return <><PageHeader title={c("Personalized Programs", "个性化课程")} crumbs={[[c("Programs","课程"),"/programs"]]} subtitle={c("Learn at your child’s pace.", "因材施教，循序渐进。")}/><Personalized detail/><Invite/></>;
}
export function SiteWhy() {
  const c = useCopy();
  return <><PageHeader title={c("Why Hello Chinese", "为什么选择你好中文")}/><Why detail/><section className="hc-wrap hc-pathway"><SectionTitle title={c("Learning Pathway", "学习路径")} subtitle={c("A progression built around each child.", "根据孩子的能力循序渐进。")}/><div className="hc-program-options">{levels.slice(0,3).map(item => <article key={item.name} className="hc-panel"><h3>{item.name}</h3><p className="hc-muted">{c(item.ages,item.agesZh)}</p><p>{c(item.description,item.zh)}</p></article>)}</div><p>{c("Placement is based on age and current language ability, not age alone.", "分级综合年龄与语言水平，而非仅按年龄。")}</p></section><Invite/></>;
}
export function SiteFAQ() {
  const c = useCopy();
  return <><PageHeader title={c("Frequently Asked Questions", "家长常问")}/><FAQList detail/><Invite/></>;
}
export function SiteAbout() {
  const c = useCopy();
  return <>
    <PageHeader title={c("About Us", "关于我们")} subtitle={c("Hello Chinese · 你好中文", "Hello Chinese · 你好中文")}/>
    <section className="hc-wrap hc-about">
      <SectionTitle title={c("Our Mission", "我们的使命")} zh="从你好开始，与世界相见"/>
      <p>{c("Hello Chinese brings children and families together through Mandarin learning and cultural experiences. We aim to help each child build confidence, discover the joy of learning Chinese, and connect with the world through language.", "你好中文通过中文学习与文化体验连接孩子及家庭。我们希望帮助每个孩子建立自信、感受中文学习的乐趣，并通过语言与世界建立联系。")}</p>
      <p>{c("Our weekend and personalized programs support children at different stages of their learning journey.", "我们的周末课程和个性化课程支持处于不同学习阶段的孩子。")}</p>
      <Button to="/programs" green>{c("Explore Our Programs", "了解我们的课程")}</Button>
    </section>
    <Invite/>
  </>;
}
export function SiteTrial() {
  const c = useCopy();
  const [query] = useSearchParams();
  const options = [...campuses.filter(x => !x.flagship).map(x => ({id:x.id,label:x.name})), ...classes.map(x => ({id:x.id,label: (x.id.startsWith("online") ? "Online · " : "In person · ") + c(x.title,x.zh)}))];
  const preview = import.meta.env.MODE === "hc-preview";
  const allowed = options.map(x => x.id);
  const initial = allowed.includes(query.get("program")) ? query.get("program") : "";
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState("");
  async function submit(e) {
    e.preventDefault();
    if (sending) return;
    if (preview) { setStatus("preview"); return; }
    setSending(true); setStatus("");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      await apiRequest("/trial-interest-email", {method:"POST", body: JSON.stringify(data)});
      setStatus("success");
    } catch { setStatus("error"); }
    finally { setSending(false); }
  }
  return <><PageHeader title={c("Book a Free Trial", "预约免费试听")} subtitle={c("Choose a trial at The Yard or request a trial at another location.", "选择 The Yard 的试听日期，或申请其他教学点的试听。")}/><section className="hc-wrap hc-trial-section"><article className="hc-panel hc-dated-trial"><h2>{c("Sunday Trials at The Yard", "The Yard 周日试听")}</h2><p>{c("Choose an available Spring 2027 class date using our existing Sunday trial form.", "通过现有周日试听表单选择 2027 春季可预约日期。")}</p><Button to="/FreeTrial" green>{c("Choose a Trial Date", "选择试听日期")}</Button></article><form className="hc-panel hc-form" onSubmit={submit}>
    {status === "success" ? <div role="status"><h2>{c("Request received!", "申请已收到！")}</h2><p>{c("Our team will contact you to confirm availability. A class is not booked until we confirm the date.", "老师会联系您确认名额与日期，试听日期确认后预约才算完成。")}</p><Button to="/programs" green>{c("Explore Programs", "查看课程")}</Button></div> : <>
    <h2>{c("Other Locations & Personalized Trial Requests", "其他教学点及个性化课程试听申请")}</h2><p className="hc-notice">{c("This is a request, not a confirmed reservation. Our team will follow up within one business day to arrange a date.", "本表单为试听申请，并非已确认预约。老师会在一个工作日内联系您安排日期。")}</p>{preview && <p className="hc-notice">{c("Interactive preview only. Please use sample details; nothing is submitted.", "交互效果预览，请使用测试信息；不会提交任何数据。")}</p>}
    <div className="hc-form-grid"><label>{c("Parent / guardian name", "家长姓名")}<input name="parentName" required maxLength={100} autoComplete="name"/></label><label>{c("Email", "邮箱")}<input type="email" name="email" required maxLength={254} autoComplete="email"/></label><label>{c("Phone (optional)", "电话（选填）")}<input type="tel" name="phone" maxLength={40} autoComplete="tel"/></label><label>{c("Child’s first name", "孩子名字")}<input name="childName" required maxLength={100}/></label><label>{c("Child’s age", "孩子年龄")}<input name="age" type="number" min="1" max="18" required/></label><label>{c("Program or location", "课程或教学点")}<select key={initial} name="program" defaultValue={initial} required><option value="">{c("Choose an option", "请选择")}</option>{options.map(x => <option value={x.id} key={x.id}>{x.label}</option>)}<option value="unsure">{c("Not sure yet", "暂不确定")}</option></select></label></div><label>{c("Learning experience / notes (optional)", "学习经历或备注（选填）")}<textarea name="notes" maxLength={1000} rows={4}/></label><p className="hc-small hc-muted">{c("We use your information to respond to this request.", "我们仅使用您提供的信息处理本次申请。")} <Link to="/Terms">{c("Terms", "条款")}</Link></p><button className="hc-button" disabled={sending} type="submit">{sending ? c("Submitting…", "提交中…") : c("Submit Request", "提交申请")} →</button>{status === "preview" && <p role="status">{c("The form is ready for submission. Preview mode does not send any data.", "表单填写完成。预览模式不会发送任何数据。")}</p>}{status === "error" && <p role="alert" className="hc-error">{c("We couldn’t submit your request. Please try again, or email hello.nihao.chinese@gmail.com.", "暂时无法提交，请重试或发送邮件至 hello.nihao.chinese@gmail.com。")}</p>}</>}
  </form></section></>;
}
