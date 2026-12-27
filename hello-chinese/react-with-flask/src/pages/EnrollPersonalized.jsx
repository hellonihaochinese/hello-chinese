import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useParams, useSearchParams } from "react-router-dom";
import { apiRequest } from "../api/client";
import { campuses } from "../site/siteData";
import { applicationPath } from "../site/classLinks";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import { useLanguage } from "../i18n/LanguageContext";
import "../styles/variables.css";
import "./EnrollPersonalized.css";

const PACKAGE_SESSIONS = 10;
const PROGRAMS = [
  {
    id: "online",
    options: [
      { id: "group", single: 40, pack: 350, group: true, minutes: "40–45", slug: "online-group" },
      { id: "onlineIndividual", single: 60, pack: 550, minutes: "40–45", slug: "online-private" },
    ],
  },
  {
    id: "private",
    options: [
      { id: "chinese", single: 80, pack: 720, minutes: "60", slug: "in-person-chinese" },
      { id: "math", single: 80, pack: 720, minutes: "60", slug: "in-person-math" },
    ],
  },
];
const DAYS = ["tuesday", "thursday", "bothDays"];

function useCopy() {
  const { t } = useLanguage();
  return (key, vars) => t(`enrollPersonalized.${key}`, vars);
}

function Facts({ course }) {
  const copy = useCopy();
  return <div className="personalized-facts">
    <span>{copy(course.group ? "groupSize" : "individualSize")}</span>
    <span aria-hidden="true">·</span>
    <span>{copy("duration", { minutes: course.minutes })}</span>
  </div>;
}

function Prices({ course, plan, onPlan }) {
  const copy = useCopy();
  const { tMoney } = useLanguage();
  const Card = onPlan ? "label" : "div";
  return <div className="personalized-prices">
    {["single", "package"].map(id => {
      const pack = id === "package";
      return <Card key={id} className={"personalized-price" + (pack ? " personalized-price--package" : "")}>
        <span className="personalized-price__label">
          {onPlan && <input type="radio" name="plan" required checked={plan === id}
            value={id} onChange={() => onPlan(id)}/>}
          {copy(pack ? "packageTitle" : "singleSession")}
        </span>
        <span className="personalized-price__amount">
          <strong>{tMoney(pack ? course.pack : course.single)}</strong>
          {pack && <s>{tMoney(course.single * PACKAGE_SESSIONS)}</s>}
        </span>
        {pack ? <>
          <span className="personalized-saving">{copy("saving", { amount: tMoney(course.single * PACKAGE_SESSIONS - course.pack) })}</span>
          <span className="personalized-installment">{copy("installmentAmount", { amount: tMoney(course.pack / 2) })}</span>
        </> : <span className="personalized-installment">{copy("perSession")}</span>}
      </Card>;
    })}
  </div>;
}

function Schedule({ course }) {
  const copy = useCopy();
  return <div className="personalized-schedule">
    <strong>{copy(course.group ? "groupSchedule" : course.id === "onlineIndividual" ? "flexibleSchedule" : "appointmentSchedule")}</strong>
    <span>{copy(course.id + "ScheduleNote")}</span>
  </div>;
}

function Catalog() {
  // The route bundle can finish loading after the router handles an anchor.
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({behavior: "instant"});
  }, [hash]);
  const { t } = useLanguage();
  const copy = useCopy();
  return <main>
    <section className="personalized-header">
      <div className="personalized-wrap">
        <Link to="/programs" className="personalized-back">{t("enrollCommon.backToPrograms")}</Link>
        <h1>{copy("title")}</h1>
        <p>{copy("desc")}</p>
      </div>
    </section>
    <div className="personalized-wrap personalized-content">
      <div className="personalized-grid">
        {PROGRAMS.map(program =>
          <section key={program.id} className="personalized-category" aria-labelledby={"personalized-" + program.id}>
            <header className="personalized-category__head">
              <h2 id={"personalized-" + program.id}>{copy(program.id + "Title")}</h2>
              <p>{copy(program.id + "Desc")}</p>
            </header>
            <div className="personalized-category__options">
              {program.options.map(course => <article className="personalized-option" key={course.id} id={"option-" + course.slug}>
                <h3>{copy(course.id + "Title")}</h3>
                <Facts course={course}/>
                <Prices course={course}/>
                <Schedule course={course}/>
                <Link className="personalized-action" to={applicationPath(course.slug)}
                  state={{ returnAnchor: "option-" + course.slug }}>{copy(course.id + "Cta")} <span aria-hidden="true">→</span></Link>
              </article>)}
            </div>
          </section>
        )}
      </div>
      <section className="personalized-payment" aria-labelledby="personalized-pay-title">
        <h2 id="personalized-pay-title">{copy("paymentTitle")}</h2>
        <div className="personalized-payment__grid">
          <div><h3>{copy("fullPayment")}</h3><p>{copy("fullPaymentNote")}</p></div>
          <div><h3>{copy("twoInstallments")}</h3><p>{copy("twoInstallmentsNote")}</p></div>
        </div>
        <p className="personalized-terms">{copy("paymentTerms")}</p>
      </section>
      <p className="personalized-contact">{copy("contactNote")}</p>
    </div>
  </main>;
}

function TuitionOptions({ course, plan, onPlan, sending }) {
  const copy = useCopy();
  const { tMoney } = useLanguage();
  return <>
    <fieldset disabled={sending}>
      <legend>{copy("choosePlan")}</legend>
      <Prices course={course} plan={plan} onPlan={onPlan}/>
      <p className="personalized-terms">{copy("paymentTerms")}</p>
    </fieldset>
    {plan === "package" && <fieldset disabled={sending}>
      <legend>{copy("choosePayment")}</legend>
      {["full", "installments"].map(option =>
        <label className="personalized-choice" key={option}>
          <input type="radio" name="payment" required value={option}/>
          <span>{copy(option === "full" ? "fullPayment" : "twoInstallments")}</span>
          <strong>{option === "full" ? tMoney(course.pack) : "2 × " + tMoney(course.pack / 2)}</strong>
          <small>{copy(option === "full" ? "fullPaymentNote" : "twoInstallmentsNote")}</small>
        </label>)}
    </fieldset>}
    {course.group ? <fieldset disabled={sending}>
      <legend>{copy("chooseDays")} · 6:30 PM ET</legend>
      {DAYS.map(day => <label className="personalized-choice" key={day}>
        <input type="radio" name="day" required value={day}/>{copy(day)}
      </label>)}
      <p className="personalized-terms">{copy("groupScheduleNote")}</p>
    </fieldset> : <Schedule course={course}/>}
  </>;
}

function Application({ course, campus }) {
  const { lang, tMoney } = useLanguage();
  const copy = useCopy();
  const { state } = useLocation();
  const [plan, setPlan] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [received, setReceived] = useState(false);
  const attempt = useRef(null);
  const heading = useRef(null);
  const online = course?.slug.startsWith("online-");
  const back = campus ? "/programs/weekend/" + campus.id
    : state?.returnAnchor === "option-" + course.slug ? "/Enroll/Personalized#" + state.returnAnchor
    : "/programs/personalized/" + (online ? "online-classes" : "in-person-classes");
  const total = plan === "package" ? course?.pack : course?.single;
  const title = campus ? campus.locationTitle : copy(course.id + "Title");
  const ageInMonths = campus?.id === "silver-spring";
  const detailsPending = campus?.id === "rockville";

  useEffect(() => {
    heading.current.focus({preventScroll: true});
    window.scrollTo({top: 0, behavior: "instant"});
  }, [received]);

  async function submit(event) {
    event.preventDefault();
    if (sending || received) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    const data = {
      parentName: values.parentName.trim(), email: values.email.trim(),
      studentName: values.studentName.trim(),
      ...(ageInMonths ? { ageMonths: Number(values.ageMonths) } : { age: Number(values.age) }),
      lang,
      ...(campus ? {campus: campus.id} : {
        course: course.id, plan, payment: plan === "single" ? "full" : values.payment,
        day: course.group ? values.day : "",
      }),
    };
    if (!data.parentName || !data.studentName) {
      form.elements.namedItem(!data.parentName ? "parentName" : "studentName").focus();
      return setError("invalid");
    }
    if (import.meta.env.MODE === "hc-preview") return setError("preview");
    setSending(true);
    setError("");
    try {
      // Reuse the key if a saved response was lost and the parent retries.
      const body = JSON.stringify(data);
      if (attempt.current?.body !== body) attempt.current = {body, requestId: crypto.randomUUID()};
      const response = await apiRequest(campus ? "/campus-application" : "/personalized-application", {
        method: "POST", body: JSON.stringify({...data, requestId: attempt.current.requestId}),
      });
      if (response?.success !== true) throw new Error("Save unconfirmed");
      attempt.current = null;
      setReceived(true);
    } catch (e) {
      setError(e.status === 400 ? "invalid" : "saveFailed");
    } finally {
      setSending(false);
    }
  }

  return <main className="personalized-wrap personalized-application">
    <Link to={back} className="personalized-back">← {copy("backClasses")}</Link>
    {received ? <section className="personalized-selection" role="status">
      <h1 ref={heading} tabIndex={-1}>{copy("received")}</h1>
      <p><strong>{title}{course && <> · {copy(plan === "single" ? "singleSession" : "packageTitle")} · {tMoney(total)}</>}</strong></p>
      <p>{copy(detailsPending ? "campusReceipt" : "nextSteps")}</p>
    </section> : <>
      <header className="personalized-intro">
        <div>
          <p className="personalized-eyebrow">{copy(campus ? "campusApplication" : online ? "onlineTitle" : "privateTitle")}</p>
          <h1 ref={heading} tabIndex={-1}>{title}</h1>
          {campus ? <p>{copy(detailsPending ? "campusInfo" : "contactNote")}</p> : <Facts course={course}/>}
        </div>
        <Link to={"/free-trial?program=" + (campus?.id ?? course.slug)}>{copy("bookTrial")} →</Link>
      </header>
      <form className="personalized-selection" onSubmit={submit} aria-busy={sending}>
        {course && <TuitionOptions course={course} plan={plan} onPlan={setPlan} sending={sending}/>}
        <fieldset className="personalized-fields" disabled={sending}>
          <legend>{copy("familyDetails")}</legend>
          <label>{copy("parentName")}<input name="parentName" required maxLength={100} autoComplete="name"/></label>
          <label>{copy("email")}<input name="email" type="email" required maxLength={254} autoComplete="email" pattern=".+@.+[.].+"/></label>
          <label>{copy("studentName")}<input name="studentName" required maxLength={100} autoComplete="off"/></label>
          {ageInMonths
            ? <label>{copy("ageMonths")}<input name="ageMonths" type="number" min="6" max="36" step="1" inputMode="numeric" required/></label>
            : <label>{copy("age")}<input name="age" type="number" min="1" max="18" step="any" inputMode="decimal" required/></label>}
        </fieldset>
        {plan && <div className="personalized-total" aria-live="polite"><span>{copy("tuitionTotal")}</span><strong>{tMoney(total)}</strong></div>}
        <button type="submit" className="personalized-submit" disabled={sending}>{copy(sending ? "submitting" : campus ? "submitCampus" : "submit")} →</button>
        {error && <p className="personalized-error" role="alert">{copy(error)}</p>}
        <p className="personalized-terms">{copy(campus ? "campusNote" : "applicationNote")} <Link to="/Terms">{copy("terms")}</Link></p>
      </form>
    </>}
  </main>;
}

export default function EnrollPersonalized() {
  const { campusId } = useParams();
  const [params] = useSearchParams();
  const campus = campuses.find(item => item.id === campusId);
  if (campusId && !campus) return <Navigate replace to="/programs/weekend#weekend-programs"/>;
  if (campus?.flagship) return <Navigate replace to="/Enroll/Sunday"/>;
  const course = PROGRAMS.flatMap(group => group.options).find(item => item.slug === params.get("course"));
  return <div className="personalized-page">
    <NavBar/>
    {campus ? <Application campus={campus} key={campus.id}/>
      : course ? <Application course={course} key={course.id}/> : <Catalog/>}
    <Footer/>
  </div>;
}
