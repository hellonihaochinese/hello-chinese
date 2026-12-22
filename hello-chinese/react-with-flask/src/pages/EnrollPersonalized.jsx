import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import { useLanguage } from "../i18n/LanguageContext";
import "../styles/variables.css";
import "./EnrollPersonalized.css";

const CONTACT = "hello.nihao.chinese@gmail.com";
const PACKAGE_SESSIONS = 10;
const PROGRAMS = [
  {
    id: "online",
    options: [
      { id: "group", single: 40, pack: 350, group: true, minutes: "40–45", subject: "Online Group Chinese" },
      { id: "onlineIndividual", single: 60, pack: 550, minutes: "40–45", subject: "Online One-on-One Chinese" },
    ],
  },
  {
    id: "private",
    options: [
      { id: "chinese", single: 80, pack: 720, minutes: "60", subject: "In-Person Private Chinese" },
      { id: "math", single: 80, pack: 720, minutes: "60", subject: "In-Person Private Math" },
    ],
  },
];
const DAYS = [
  { id: "tuesday", en: "Tuesday" },
  { id: "thursday", en: "Thursday" },
  { id: "bothDays", en: "Tuesday and Thursday" },
];

function EnrollPersonalized() {
  const { t, tMoney } = useLanguage();
  const copy = (key, vars) => t(`enrollPersonalized.${key}`, vars);
  const [course, setCourse] = useState(null);
  const [plan, setPlan] = useState("");
  const [payment, setPayment] = useState("");
  const [day, setDay] = useState("");
  const selectionRef = useRef(null);
  const selectionTitleRef = useRef(null);
  const lastButton = useRef(null);

  useEffect(() => {
    if (course) {
      selectionTitleRef.current?.focus({ preventScroll: true });
      selectionRef.current?.scrollIntoView({ block: "start" });
    }
  }, [course]);

  const selectCourse = (option, event) => {
    lastButton.current = event.currentTarget;
    setCourse(option);
    setPlan("");
    setPayment("");
    setDay("");
  };

  const total = course ? (plan === "package" ? course.pack : plan === "single" ? course.single : null) : null;
  const ready = course && plan && (plan === "single" || payment) && (!course.group || day);
  const emailBody = ready ? [
    "Hello Chinese Team,",
    "",
    "I would like to inquire about the following program:",
    `Course: ${course.subject}`,
    `Duration: ${course.minutes} minutes per session`,
    `Plan: ${plan === "package" ? "10-session package" : "Single session"}`,
    `Tuition per student: $${total}`,
    `Payment: ${plan === "package" && payment === "installments" ? `Two payments of $${total / 2} (before sessions 1 and 6)` : "Pay in full"}`,
    `Schedule: ${course.group ? `${DAYS.find((d) => d.id === day).en} at 6:30 PM ET (subject to adjustment)` : "To be arranged"}`,
    "",
    "Please let me know about availability and the next steps.",
  ].join("\n") : "";

  return (
    <div className="personalized-page">
      <NavBar />
      <main>
        <section className="personalized-header">
          <div className="personalized-wrap">
            <NavLink to="/" className="personalized-back">
              {t("enrollCommon.backToPrograms")}
            </NavLink>
            <h1>{copy("title")}</h1>
            <p>{copy("desc")}</p>
          </div>
        </section>
        <div className="personalized-wrap personalized-content">
          <div className="personalized-grid">
            {PROGRAMS.map((program) => (
              <section key={program.id} className="personalized-category" aria-labelledby={`personalized-${program.id}`}>
                <header className="personalized-category__head">
                  <h2 id={`personalized-${program.id}`}>{copy(`${program.id}Title`)}</h2>
                  <p>{copy(`${program.id}Desc`)}</p>
                </header>
                <div className="personalized-category__options">
                  {program.options.map((option) => (
                    <article className="personalized-option" key={option.id}>
                      <h3>{copy(`${option.id}Title`)}</h3>
                      <div className="personalized-facts">
                        <span>{copy(option.group ? "groupSize" : "individualSize")}</span>
                        <span aria-hidden="true">·</span>
                        <span>{copy("duration", { minutes: option.minutes })}</span>
                      </div>
                      <div className="personalized-prices">
                        <div className="personalized-price">
                          <div className="personalized-price__label">{copy("singleSession")}</div>
                          <div className="personalized-price__amount"><strong>{tMoney(option.single)}</strong></div>
                          <div className="personalized-installment">{copy("perSession")}</div>
                        </div>
                        <div className="personalized-price personalized-price--package">
                          <div className="personalized-price__label">{copy("packageTitle")}</div>
                          <div className="personalized-price__amount">
                            <strong>{tMoney(option.pack)}</strong>
                            <s>{tMoney(option.single * PACKAGE_SESSIONS)}</s>
                          </div>
                          <div className="personalized-saving">{copy("saving", { amount: tMoney(option.single * PACKAGE_SESSIONS - option.pack) })}</div>
                          <div className="personalized-installment">{copy("installmentAmount", { amount: tMoney(option.pack / 2) })}</div>
                        </div>
                      </div>
                      <div className="personalized-schedule">
                        <strong>{copy(option.group ? "groupSchedule" : option.id === "onlineIndividual" ? "flexibleSchedule" : "appointmentSchedule")}</strong>
                        <span>{copy(`${option.id}ScheduleNote`)}</span>
                      </div>
                      <button type="button" className="personalized-action" onClick={(event) => selectCourse(option, event)} aria-expanded={course?.id === option.id}>
                        {copy(`${option.id}Cta`)} <span aria-hidden="true">→</span>
                      </button>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <section className="personalized-payment" aria-labelledby="personalized-pay-title">
            <h2 id="personalized-pay-title">{copy("paymentTitle")}</h2>
            <div className="personalized-payment__grid">
              <div><h3>{copy("fullPayment")}</h3><p>{copy("fullPaymentNote")}</p></div>
              <div><h3>{copy("twoInstallments")}</h3><p>{copy("twoInstallmentsNote")}</p></div>
            </div>
            <p className="personalized-terms">{copy("paymentTerms")}</p>
          </section>

          {course && (
            <section ref={selectionRef} className="personalized-selection" aria-labelledby="personalized-selection-title">
              <div className="personalized-selection__head">
                <h2 tabIndex={-1} ref={selectionTitleRef} id="personalized-selection-title">{copy("selectionTitle")}: {copy(`${course.id}Title`)}</h2>
                <button type="button" className="personalized-close" onClick={() => { setCourse(null); lastButton.current?.focus(); }}>{copy("cancel")}</button>
              </div>
              <fieldset>
                <legend>{copy("choosePlan")}</legend>
                {[["single", course.single, "singleSession"], ["package", course.pack, "packageTitle"]].map(([id, amount, label]) => (
                  <label className="personalized-choice" key={id}>
                    <input type="radio" name="personalized-plan" checked={plan === id} onChange={() => { setPlan(id); setPayment(""); }} />
                    <span>{copy(label)}</span><strong>{tMoney(amount)}</strong>
                  </label>
                ))}
              </fieldset>
              {plan === "package" && (
                <fieldset>
                  <legend>{copy("choosePayment")}</legend>
                  <label className="personalized-choice"><input type="radio" name="personalized-payment" checked={payment === "full"} onChange={() => setPayment("full")} /><span>{copy("fullPayment")}</span><strong>{tMoney(course.pack)}</strong></label>
                  <label className="personalized-choice"><input type="radio" name="personalized-payment" checked={payment === "installments"} onChange={() => setPayment("installments")} /><span>{copy("installmentAmount", { amount: tMoney(course.pack / 2) })}</span></label>
                </fieldset>
              )}
              {course.group && (
                <fieldset>
                  <legend>{copy("chooseDays")} · 6:30 PM ET</legend>
                  {DAYS.map((d) => <label className="personalized-choice" key={d.id}><input type="radio" name="personalized-day" checked={day === d.id} onChange={() => setDay(d.id)} /><span>{copy(d.id)}</span></label>)}
                  <p className="personalized-terms">{copy("groupScheduleNote")}</p>
                </fieldset>
              )}
              {total !== null && <div className="personalized-total" aria-live="polite"><span>{copy("tuitionTotal")}</span><strong>{tMoney(total)}</strong></div>}
              {ready ? <a className="personalized-email" href={`mailto:${CONTACT}?subject=${encodeURIComponent(course.subject + " Inquiry")}&body=${encodeURIComponent(emailBody)}`}>{copy("continueEmail")} →</a> : <button type="button" disabled className="personalized-email">{copy("continueEmail")} →</button>}
              <p className="personalized-terms">{copy("inquiryNote")}</p>
            </section>
          )}
          <p className="personalized-contact">{copy("contactNote")}</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default EnrollPersonalized;
