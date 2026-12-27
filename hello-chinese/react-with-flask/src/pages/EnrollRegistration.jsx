import { useSchoolDay } from "../data/useSchoolDay";
import React, { useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  PLANS,
  SIBLING_DISCOUNT,
  householdQuote,
  ageFromDOB, parentWarning, studentWarning,
  paymentSchedule,
  TERMS, festivalOpen, eventRsvpPayload, validateDateSelectionInfo, planConflict,
} from "../data/enrollment";

import {
  readDraft,
  writeDraft,
  clearDraft,
  removeEnrollment,
  money,
} from "../data/enrollmentDraft";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import LegalModal from "../components/LegalModal";
import { LEGAL_VERSION } from "../data/legal";
import { apiRequest } from "../api/client";
import { useLanguage } from "../i18n/LanguageContext";
import FestivalRsvpFields from "../components/FestivalRsvpFields";
import MathGradeSelect from "../components/MathGradeSelect";
import { gradeLabel } from "../data/grades";
import "./EnrollRegistration.css";

// Copy lives in i18n/translations.js under enrollReg. Steps carry only a key.
const STEPS = [
  { key: "parent", labelKey: "stepParent" },
  { key: "student", labelKey: "stepStudent" },
  { key: "addchild", labelKey: "stepAddChild" },
  { key: "review", labelKey: "stepReview" },
];

// Steps 5-8: parent information is collected once, then each child gets its own
// student details, and the household is reviewed as a whole before submitting.
export default function EnrollRegistration({ onSubmit }) {
  const [search] = useSearchParams();
  const { t, lang, locale } = useLanguage();
  const initial = useMemo(() => readDraft(), []);

  const [eventRsvp, setEventRsvp] = useState(initial.eventRsvp);
  const [eventEditing, setEventEditing] = useState(false);
  const [parent, setParent] = useState(initial.parent);
  const [enrollments, setEnrollments] = useState(initial.enrollments);
  const [childIndex, setChildIndex] = useState(() => {
    const wanted =
      Number(search.get("child")) || initial.enrollments.length || 1;
    return Math.min(
      Math.max(0, wanted - 1),
      Math.max(0, initial.enrollments.length - 1),
    );
  });
  const [step, setStep] = useState(() => parentWarning(initial.parent) ? "parent" : "student");
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [payment, setPayment] = useState("full");
  const [mediaConsent, setMediaConsent] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  // null when closed, otherwise the tab the parent asked for.
  const [legalTab, setLegalTab] = useState(null);
  const todayISO = useSchoolDay();
  const [warning, setWarning] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const firstSubmittedAt = useRef(initial.firstSubmittedAt);
  // True while the send is in flight, so the button can lock itself.
  const [sending, setSending] = useState(false);

  const msg = (info) => (info ? t(`enrollReg.${info.code}`, info.vars) : "");
  const childLabel = (e, i) =>
    e?.student?.name || t("enrollReg.childFallback", { n: i + 1 });
  const joinMonths = (names) => {
    if (!names || !names.length) return "";
    if (lang === "zh") return names.join("、");
    if (names.length === 1) return names[0];
    return (
      names.slice(0, -1).join(", ") +
      (names.length === 2 ? " and " : ", and ") +
      names[names.length - 1]
    );
  };

  const persist = (nextParent = parent, nextEnrollments = enrollments, nextRsvp = eventRsvp) =>
    writeDraft({ parent: nextParent, enrollments: nextEnrollments, eventRsvp: nextRsvp, firstSubmittedAt: firstSubmittedAt.current });
  const updateEvent = (fields) => {
    const next = { ...eventRsvp, ...fields };
    setEventRsvp(next);
    setWarning(null);
    persist(parent, enrollments, next);
  };
  const rsvp = eventRsvpPayload(eventRsvp, todayISO);

  const updateParent = (field) => (event) => {
    const next = { ...parent, [field]: event.target.value };
    setParent(next);
    setWarning(null);
    persist(next, enrollments);
  };

  const updateStudent = (field) => (event) => {
    const value = event.target.value;
    const next = enrollments.map((e, i) =>
      i === childIndex
        ? { ...e, student: { ...(e.student || {}), [field]: value } }
        : e,
    );
    setEnrollments(next);
    setWarning(null);
    persist(parent, next);
  };

  const removeChild = (i) => {
    const label = childLabel(enrollments[i], i);
    if (!window.confirm(t("enrollReg.removeConfirm", { name: label }))) return;
    const next = removeEnrollment(i);
    setEnrollments(next);
    setChildIndex((idx) => Math.min(idx, Math.max(0, next.length - 1)));
    setWarning(null);
  };

  const {
    rows, subtotal: householdSubtotal, siblingDiscount: sibling,
    packageSavings, total: householdTotal, savings: householdSavings,
  } = householdQuote(enrollments.map((e) => ({
    planId: e.planId,
    sundayCount: e.dates?.length || 0,
  })));
  const schedule = paymentSchedule(
    householdTotal,
    todayISO,
    undefined,
    locale,
  );
  const installments = schedule.installments;
  const planClosed = !schedule.available;
  // A closed plan falls back to paying in full.
  const payMethod = planClosed ? "full" : payment;
  const monthsLabel = joinMonths(schedule.monthNames);
  const lengthLabel = t(
    schedule.count === 1 ? "enrollReg.payMonthsOne" : "enrollReg.payMonthsMany",
    {
      n: schedule.count,
    },
  );

  const savingsDetail = [
    packageSavings > 0
      ? t("enrollReg.savePackage", { amount: money(packageSavings) })
      : null,
    sibling > 0 ? t("enrollReg.saveSibling", { amount: money(sibling) }) : null,
  ]
    .filter(Boolean)
    .join(" · ");

  if (!enrollments.length) {
    return (
      <>
        <NavBar />
        <main className="reg reg--empty">
          <h1>{t("enrollReg.emptyTitle")}</h1>
          <p>{t("enrollReg.emptyDesc")}</p>
          <Link className="reg__cta" to="/enroll/sunday">
            {t("enrollReg.emptyCta")}
          </Link>
        </main>
        <Footer />
      </>
    );
  }

  if (receipt) {
    const childCount =
      enrollments.length === 1
        ? t("enrollReg.childCountOne")
        : t("enrollReg.childCountMany", { n: enrollments.length });
    return (
      <>
        <NavBar />
        <main className="reg reg--done">
          <span className="reg__tick" aria-hidden="true">
            ✓
          </span>
          <h1>{t("enrollReg.doneTitle")}</h1>
          <p>
            {t("enrollReg.doneBody", {
              name: parent.name.split(" ")[0] || t("enrollReg.doneThere"),
              children: childCount,
            })}
          </p>
          {receipt.emailSent === false && <p role="status">
            {lang === "zh"
              ? "报名已保存，但确认邮件未能发出。请勿重复提交。如需确认副本，请联系 "
              : "Your registration is saved, but we couldn’t send the confirmation email. Please don’t resubmit. For a copy, contact "}
            <a href="mailto:hello.nihao.chinese@gmail.com">hello.nihao.chinese@gmail.com</a>.
          </p>}
          {receipt.duplicate && <p role="status">
            {lang === "zh"
              ? "之前的报名已保存，无需再次提交。如未收到确认邮件，请联系 "
              : "Your earlier registration is on file. If you haven’t received a confirmation email, contact "}
            <a href="mailto:hello.nihao.chinese@gmail.com">hello.nihao.chinese@gmail.com</a>.
          </p>}
          <div className="reg__doneTotal">
            <span>{t("enrollReg.doneTotalLabel")}</span>
            <strong>{money(householdTotal)}</strong>
          </div>
          <Link className="reg__cta" to="/programs">
            {t("enrollReg.doneCta")}
          </Link>
        </main>
        <Footer />
      </>
    );
  }

  const current = enrollments[childIndex];
  const student = current?.student || {};
  const activeIdx = STEPS.findIndex((s) => s.key === step);

  const goBack = (event) => {
    const prev = { student: "parent", addchild: "student", review: "addchild" }[
      step
    ];
    if (!prev) return;
    event.preventDefault();
    setWarning(null);
    setStep(prev);
  };

  const backLabel = t(
    {
      parent: "enrollReg.backToSundays",
      student: "enrollReg.backToParent",
      addchild: "enrollReg.backToStudent",
      review: "enrollReg.backToAddChild",
    }[step],
  );

  const backTo =
    step === "parent" && current
      ? `/enroll/sundays?level=${current.levelKey}&plan=${current.planId}&child=${childIndex + 1}`
      : "#";

  const submit = async () => {
    if (enrollments.some((entry) => planConflict(entry.levelKey, entry.planId) ||
        validateDateSelectionInfo(entry.dates, TERMS[0]))) {
      setWarning({ code: "warnInvalidDates", vars: {} });
      return;
    }
    if (!rsvp) {
      setWarning({ code: eventRsvp.responded ? "warnEventCount" : "warnEventChoice", vars: {} });
      return;
    }
    const parentError = parentWarning(parent);
    if (parentError) {
      setStep("parent");
      setWarning({ code: parentError });
      return;
    }
    const incomplete = enrollments.findIndex(entry => studentWarning(entry, todayISO));
    if (incomplete !== -1) {
      setChildIndex(incomplete);
      setStep("student");
      setWarning({ code: studentWarning(enrollments[incomplete], todayISO) });
      return;
    }
    if (!policyAccepted) {
      setWarning({ code: "warnPolicy", vars: {} });
      return;
    }
    if (!termsAccepted) {
      setWarning({ code: "warnTerms", vars: {} });
      return;
    }
    const payload = {
      type: "enrollment",
      term: TERMS[0].label,
      eventRsvp: rsvp,
      // Recorded so the confirmation email can be sent in the language the
      // family actually enrolled in.
      language: lang,
      parent: { ...parent, name: parent.name.trim(), email: parent.email.trim(), phone: parent.phone.trim() },
      children: enrollments.map((e, i) => ({
        student: {
          ...e.student, name: e.student.name.trim(), grade: e.student.grade.trim(),
          age: ageFromDOB(e.student.dob, todayISO),
        },
        levelKey: e.levelKey,
        levelName: e.levelName,
        planId: e.planId,
        planName: e.planName,
        schedule: e.schedule,
        sessionDates: e.dates,
        pricing: rows[i].quote,
      })),
      householdSubtotal,
      siblingDiscount: sibling,
      packageSavings,
      householdTotal,
      householdSavings,
      payment:
        payMethod === "plan"
          ? { method: "plan", installments }
          : { method: "full", amount: householdTotal },
      policyAcknowledged: true,
      // Which version of the published document the family agreed to.
      termsAccepted: true,
      termsVersion: LEGAL_VERSION,
      privacy: { mediaConsent },
    };
    // Keep the first attempt timestamp with the existing tab's draft. The
    // server also compares the enrollment details before treating it as a retry.
    firstSubmittedAt.current ??= new Date().toISOString();
    payload.submittedAt = firstSubmittedAt.current;
    setSending(true);
    let response;
    try {
      persist();
      response = await apiRequest("/sunday-registration-email", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (response?.message !== "OK") throw new Error("Registration not confirmed");
    } catch {
      setWarning({ code: "warnSend", vars: {} });
      setSending(false);
      return;
    }
    setSending(false);
    if (onSubmit) onSubmit(payload);
    clearDraft();
    setWarning(null);
    firstSubmittedAt.current = null;
    setReceipt(response);
  };

  return (
    <>
      <NavBar />
      <main className="reg">
        <Link className="reg__back" to={backTo} onClick={goBack}>
          ← {backLabel}
        </Link>

        <ol className="stepper" aria-label={t("enrollReg.stepperAria")}>
          {STEPS.map((s, i) => (
            <li
              key={s.key}
              className={`stepper__item${i < activeIdx ? " stepper__item--done" : ""}${i === activeIdx ? " stepper__item--active" : ""}`}
            >
              <span className="stepper__dot">
                {i < activeIdx ? "✓" : i + 1}
              </span>
              <span className="stepper__label">
                {t(`enrollReg.${s.labelKey}`)}
              </span>
            </li>
          ))}
        </ol>

        {step === "parent" && (
          <>
            <h1 className="reg__title">{t("enrollReg.parentTitle")}</h1>
            <p className="reg__lede">{t("enrollReg.parentLede")}</p>
            <section className="card">
              <div className="field-grid">
                <label className="field">
                  <span>{t("enrollReg.parentName")}</span>
                  <input
                    type="text"
                    value={parent.name}
                    onChange={updateParent("name")}
                    placeholder={t("enrollReg.parentNamePlaceholder")}
                  />
                </label>
                <label className="field">
                  <span>{t("enrollReg.parentEmail")}</span>
                  <input
                    type="email"
                    aria-invalid={warning?.code === "warnParentEmail"}
                    value={parent.email}
                    onChange={updateParent("email")}
                    placeholder={t("enrollReg.parentEmailPlaceholder")}
                  />
                </label>
                <label className="field">
                  <span>{t("enrollReg.parentPhone")}</span>
                  <input
                    type="tel"
                    aria-invalid={warning?.code === "warnParentPhone"}
                    value={parent.phone}
                    onChange={updateParent("phone")}
                    placeholder={t("enrollReg.parentPhonePlaceholder")}
                  />
                </label>
              </div>
              <label className="field field--full">
                <span>{t("enrollReg.parentNotes")}</span>
                <textarea
                  rows={3}
                  value={parent.notes}
                  onChange={updateParent("notes")}
                  placeholder={t("enrollReg.parentNotesPlaceholder")}
                />
              </label>
            </section>
            {warning && <p className="reg__warning" role="alert">{msg(warning)}</p>}
            <button
              type="button"
              className="reg__primary"
              onClick={() => {
                const code = parentWarning(parent);
                if (code) {
                  setWarning({ code });
                  return;
                }
                persist();
                setStep("student");
              }}
            >
              {t("enrollReg.parentContinue")}
            </button>
          </>
        )}

        {step === "student" && (
          <>
            <h1 className="reg__title">
              {enrollments.length > 1
                ? t("enrollReg.studentTitleChild", { n: childIndex + 1 })
                : t("enrollReg.studentTitle")}
            </h1>
            <p className="reg__lede">{t("enrollReg.studentLede")}</p>

            <section className="plancard">
              <div className="plancard__level">
                {t(`enrollData.levelName.${current.levelKey}`)}
                {current.levelKey !== "math"
                  ? ` ${t("enrollPlans.titleSuffix")}`
                  : ""}
              </div>
              <div className="plancard__plan">
                {t("enrollDates.planTitle", {
                  order: PLANS[current.planId]
                    ? PLANS[current.planId].order
                    : current.planId,
                  name: t(`enrollData.planName.${current.planId}`),
                })}
              </div>
              <ul className="plancard__blocks">
                {(current.schedule || []).map((b, i) => (
                  <li key={b.time + i}>
                    <span aria-hidden="true">✓</span>
                    <span className="plancard__time">{b.time}</span>
                    <span>
                      ·{" "}
                      {b.labelKey
                        ? t(`enrollData.slot.${b.labelKey}`)
                        : b.label}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="plancard__foot">
                <span>
                  {t("enrollReg.sundaysSelected", {
                    n: (current.dates || []).length,
                  })}
                </span>
                <strong>
                  {t("enrollReg.subtotalLabel", {
                    amount: money(rows[childIndex].subtotal),
                  })}
                </strong>
              </div>
            </section>

            <section className="card">
              <div className="field-grid">
                <label className="field">
                  <span>{t("enrollReg.childName")}</span>
                  <input
                    type="text"
                    value={student.name || ""}
                    onChange={updateStudent("name")}
                    placeholder={t("enrollReg.childNamePlaceholder")}
                  />
                </label>
                <label className="field">
                  <span>{t("enrollReg.dob")}</span>
                  <input
                    type="date"
                    value={student.dob || ""}
                    onChange={updateStudent("dob")}
                    max={todayISO}
                    aria-label={t("enrollReg.dob")}
                    aria-describedby="reg-age-hint"
                  />
                  <em className="field__derived" id="reg-age-hint">
                    {ageFromDOB(student.dob) === null
                      ? t("enrollReg.dobHint")
                      : t("enrollReg.ageValue", {
                          age: ageFromDOB(student.dob),
                        })}
                  </em>
                </label>
                <label className="field">
                  <span>{t("enrollReg.grade")}</span>
                  {PLANS[current.planId]?.math ? (
                    <MathGradeSelect value={student.grade} onChange={updateStudent("grade")} />
                  ) : (
                    <input
                      type="text"
                      value={student.grade || ""}
                      onChange={updateStudent("grade")}
                      placeholder={t("enrollReg.gradePlaceholder")}
                    />
                  )}
                </label>
                <label className="field">
                  <span>
                    {t("enrollReg.school")} <em>{t("enrollReg.optional")}</em>
                  </span>
                  <input
                    type="text"
                    value={student.school || ""}
                    onChange={updateStudent("school")}
                    placeholder={t("enrollReg.schoolPlaceholder")}
                  />
                </label>
              </div>
              <label className="field field--full">
                <span>
                  {t("enrollReg.background")} <em>{t("enrollReg.optional")}</em>
                </span>
                <select
                  value={student.background || ""}
                  onChange={updateStudent("background")}
                >
                  <option value="">{t("enrollReg.backgroundSelect")}</option>
                  <option value="none">{t("enrollReg.backgroundNone")}</option>
                  <option value="home">{t("enrollReg.backgroundHome")}</option>
                  <option value="some">{t("enrollReg.backgroundSome")}</option>
                  <option value="year">{t("enrollReg.backgroundYear")}</option>
                  <option value="fluent">
                    {t("enrollReg.backgroundFluent")}
                  </option>
                </select>
              </label>
            </section>

            {warning && <p className="reg__warning" role="alert">{msg(warning)}</p>}
            <button
              type="button"
              className="reg__primary"
              onClick={() => {
                const code = studentWarning(current, todayISO);
                if (code) {
                  setWarning({ code });
                  return;
                }
                persist();
                setStep("addchild");
              }}
            >
              {t("enrollReg.continue")}
            </button>
          </>
        )}

        {step === "addchild" && (
          <>
            <h1 className="reg__title">{t("enrollReg.addChildTitle")}</h1>
            <p className="reg__lede">{t("enrollReg.addChildLede")}</p>
            <section className="card">
              <h2 className="card__title">{t("enrollReg.addChildQuestion")}</h2>
              <p className="card__text">{t("enrollReg.addChildText")}</p>
              <div className="choice">
                <button
                  type="button"
                  className="choice__no"
                  onClick={() => setStep("review")}
                >
                  {t("enrollReg.addChildNo")}
                </button>
                <Link
                  className="choice__yes"
                  to={`/enroll/sunday?child=${enrollments.length + 1}`}
                  onClick={() => persist()}
                >
                  {t("enrollReg.addChildYes")}
                </Link>
              </div>
            </section>
            <p className="reg__hint">
              {t("enrollReg.enrolledSoFar", {
                names: enrollments.map((e, i) => childLabel(e, i)).join(", "),
                amount: money(householdTotal),
              })}
            </p>
          </>
        )}

        {step === "review" && (
          <>
            <h1 className="reg__title">{t("enrollReg.reviewTitle")}</h1>
            <p className="reg__lede">{t("enrollReg.reviewLede")}</p>

            <section className="card">
              <div className="card__head">
                <h2 className="card__title">{t("enrollReg.parentTitle")}</h2>
                <button
                  type="button"
                  className="edit"
                  onClick={() => setStep("parent")}
                >
                  {t("enrollReg.edit")}
                </button>
              </div>
              <dl className="sumlist">
                <div>
                  <dt>{t("enrollReg.fieldName")}</dt>
                  <dd>{parent.name}</dd>
                </div>
                <div>
                  <dt>{t("enrollReg.fieldEmail")}</dt>
                  <dd>{parent.email}</dd>
                </div>
                <div>
                  <dt>{t("enrollReg.fieldPhone")}</dt>
                  <dd>{parent.phone}</dd>
                </div>
              </dl>
            </section>

            {enrollments.map((e, i) => (
              <section className="card" key={i}>
                <div className="card__head">
                  <h2 className="card__title">
                    {t("enrollReg.childSummary", { n: i + 1 })}
                  </h2>
                  <div className="card__actions">
                    <button
                      type="button"
                      className="edit"
                      onClick={() => {
                        setChildIndex(i);
                        setStep("student");
                      }}
                    >
                      {t("enrollReg.edit")}
                    </button>
                    {enrollments.length > 1 && (
                      <button
                        type="button"
                        className="remove"
                        title={t("enrollReg.removeTitle")}
                        aria-label={t("enrollReg.removeAria", {
                          name: childLabel(e, i),
                        })}
                        onClick={() => removeChild(i)}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
                <dl className="sumlist">
                  <div>
                    <dt>{t("enrollReg.fieldStudent")}</dt>
                    <dd>
                      {[
                        e.student?.name || t("enrollReg.namePending"),
                        ageFromDOB(e.student?.dob) !== null &&
                          t("enrollReg.ageValue", {
                            age: ageFromDOB(e.student.dob),
                          }),
                        gradeLabel(e.student?.grade, lang),
                        e.student?.school,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </dd>
                  </div>
                  <div>
                    <dt>{t("enrollReg.fieldProgram")}</dt>
                    <dd>
                      {t(`enrollData.levelName.${e.levelKey}`)} ·{" "}
                      {t(`enrollData.planName.${e.planId}`)}
                    </dd>
                  </div>
                  <div>
                    <dt>{t("enrollReg.fieldSchedule")}</dt>
                    <dd>
                      {(e.schedule || [])
                        .map(
                          (b) =>
                            `${b.time} ${b.labelKey ? t(`enrollData.slot.${b.labelKey}`) : b.label}`,
                        )
                        .join(" · ")}
                    </dd>
                  </div>
                  <div>
                    <dt>{t("enrollReg.fieldSundays")}</dt>
                    <dd>
                      {t("enrollReg.countSelected", {
                        n: (e.dates || []).length,
                      })}
                    </dd>
                  </div>
                  <div>
                    <dt>{t("enrollReg.fieldSubtotal")}</dt>
                    <dd>
                      <strong>{money(rows[i].subtotal)}</strong>
                    </dd>
                  </div>
                </dl>
              </section>
            ))}

            {festivalOpen(todayISO) && (
              <section className="card">
                <div className="card__head">
                  <h2 className="card__title">{t("enrollReg.festivalTitle")}</h2>
                  {rsvp && (
                    <button type="button" className="edit" onClick={() => setEventEditing((editing) => !editing)}>
                      {t(eventEditing ? "enrollReg.festivalDone" : "enrollReg.edit")}
                    </button>
                  )}
                </div>
                <p className="card__text">{t("enrollReg.festivalDesc")}</p>
                {(eventEditing || !rsvp) ? (
                  <FestivalRsvpFields value={eventRsvp} onChange={updateEvent} />
                ) : (
                  <dl className="sumlist">
                    <div>
                      <dt>{t("enrollDates.festivalQuestion")}</dt>
                      <dd>{t(rsvp.attending ? "enrollDates.festivalYes" : "enrollDates.festivalNo")}</dd>
                    </div>
                    {rsvp.attending && <>
                      <div><dt>{t("enrollReg.festivalAdults")}</dt><dd>{rsvp.adults}</dd></div>
                      <div><dt>{t("enrollReg.festivalChildren")}</dt><dd>{rsvp.children}</dd></div>
                      <div><dt>{t("enrollReg.festivalTotalLabel")}</dt><dd>{rsvp.total} · $0</dd></div>
                    </>}
                  </dl>
                )}
              </section>
            )}

            <section className="household">
              <div className="household__eyebrow">
                {t("enrollReg.householdEyebrow")}
              </div>
              <dl className="household__list">
                {enrollments.map((e, i) => (
                  <div key={i}>
                    <dt>{childLabel(e, i)}</dt>
                    <dd>{money(rows[i].subtotal)}</dd>
                  </div>
                ))}
              </dl>
              {sibling > 0 && (
                <div className="household__sub">
                  <span>{t("enrollReg.subtotal")}</span>
                  <span>{money(householdSubtotal)}</span>
                </div>
              )}
              {sibling > 0 && (
                <div className="household__sub household__sub--off">
                  <span>
                    {t("enrollReg.siblingDiscount", { n: enrollments.length })}
                  </span>
                  <span>&minus;{money(sibling)}</span>
                </div>
              )}
              <div className="household__total">
                <span>{t("enrollReg.totalDue")}</span>
                <strong>{money(householdTotal)}</strong>
              </div>
              {householdSavings > 0 && (
                <div className="savings">
                  <span className="savings__amount">
                    {t("enrollReg.youSave", {
                      amount: money(householdSavings),
                    })}
                  </span>
                  <span className="savings__detail">{savingsDetail}</span>
                </div>
              )}
              <p className="household__note">
                {enrollments.length < 2
                  ? t("enrollReg.householdNoteOne", {
                      amount: money(SIBLING_DISCOUNT),
                    })
                  : t("enrollReg.householdNoteMany")}
              </p>
            </section>

            <section className="card">
              <h2 className="card__title">{t("enrollReg.payTitle")}</h2>
              <div className="pay">
                <label
                  className={`pay__opt${payMethod === "full" ? " pay__opt--on" : ""}`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={payMethod === "full"}
                    onChange={() => setPayment("full")}
                  />
                  <span className="pay__body">
                    <span className="pay__name">{t("enrollReg.payFull")}</span>
                    <span className="pay__meta">
                      {t("enrollReg.payFullMeta")}
                    </span>
                  </span>
                  <span className="pay__amount">{money(householdTotal)}</span>
                </label>
                <label
                  className={`pay__opt${payMethod === "plan" ? " pay__opt--on" : ""}${planClosed ? " pay__opt--off" : ""}`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={payMethod === "plan"}
                    disabled={planClosed}
                    onChange={() => setPayment("plan")}
                  />
                  <span className="pay__body">
                    <span className="pay__name">
                      {planClosed
                        ? t("enrollReg.payPlanUnavailable")
                        : t("enrollReg.payPlan", { months: lengthLabel })}
                    </span>
                    <span className="pay__meta">
                      {planClosed
                        ? t("enrollReg.payPlanClosedMeta")
                        : t("enrollReg.payPlanMeta", { months: monthsLabel })}
                    </span>
                  </span>
                  <span className="pay__amount">
                    {money(
                      installments.length
                        ? installments[installments.length - 1].amount
                        : 0,
                    )}
                    <em>{t("enrollReg.perMonth")}</em>
                  </span>
                </label>
              </div>
              {payMethod === "plan" && (
                <ul className="split">
                  {installments.map((p) => (
                    <li key={p.iso}>
                      <span className="split__month">{p.label}</span>
                      <span className="split__due">
                        {t("enrollReg.dueOn", { date: p.due })}
                      </span>
                      <strong>{money(p.amount)}</strong>
                    </li>
                  ))}
                </ul>
              )}
              <p className="pay__help">
                {planClosed
                  ? t("enrollReg.payClosedNote")
                  : t("enrollReg.payHelp")}
              </p>
            </section>

            <section className="card">
              <h2 className="card__title">{t("enrollReg.policyTitle")}</h2>
              <p className="card__text">{t("enrollReg.policySummary")}</p>
              <p className="card__text">{t("enrollReg.policyMakeupFirst")}</p>
              <p className="card__text card__text--tight">
                {t("enrollReg.policyMakeupChoose")}
              </p>
              <ul className="policy-list">
                <li>
                  <strong>{t("enrollReg.policyCreditLabel")}</strong> —{" "}
                  {t("enrollReg.policyCreditDesc")}
                </li>
                <li>
                  <strong>{t("enrollReg.policyRefundLabel")}</strong> —{" "}
                  {t("enrollReg.policyRefundDesc")}
                </li>
              </ul>
              <label className="policy">
                <input
                  type="checkbox"
                  checked={policyAccepted}
                  onChange={() => {
                    setPolicyAccepted((v) => !v);
                    setWarning(null);
                  }}
                />
                <span>{t("enrollReg.policyAccept")}</span>
              </label>
            </section>

            <section className="card">
              <h2 className="card__title">{t("enrollReg.privacyTitle")}</h2>
              <p className="card__text">
                {t("enrollReg.privacySummary")}{" "}
                <strong>{t("enrollReg.privacyPromise")}</strong>
              </p>
              <p className="card__text media-consent__statement" id="media-consent-statement">
                {t("enrollReg.privacyConsent")}
              </p>
              <fieldset className="media-consent" aria-describedby="media-consent-statement media-consent-hint">
                <legend>{t("enrollReg.privacyQuestion")}</legend>
                <div className="media-consent__choices">
                  <label className={`media-consent__choice${mediaConsent ? " media-consent__choice--selected" : ""}`}>
                    <input type="radio" name="mediaConsent" value="yes" checked={mediaConsent} onChange={() => setMediaConsent(true)} />
                    <span>{t("enrollReg.privacyYes")}</span>
                  </label>
                  <label className={`media-consent__choice${!mediaConsent ? " media-consent__choice--selected" : ""}`}>
                    <input type="radio" name="mediaConsent" value="no" checked={!mediaConsent} onChange={() => setMediaConsent(false)} />
                    <span>{t("enrollReg.privacyNo")}</span>
                  </label>
                </div>
                <p className="policy__hint media-consent__hint" id="media-consent-hint">
                  {t("enrollReg.privacyHint")}
                </p>
              </fieldset>
            </section>

            <section className="card">
              <h2 className="card__title">{t("enrollReg.termsTitle")}</h2>
              <p className="card__text">{t("enrollReg.termsLede")}</p>
              <label className="policy">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={() => {
                    setTermsAccepted((v) => !v);
                    setWarning(null);
                  }}
                />
                <span>
                  {t("enrollReg.termsAgreePre")}{" "}
                  <button
                    type="button"
                    className="policy__link"
                    onClick={(e) => {
                      e.preventDefault();
                      setLegalTab("terms");
                    }}
                  >
                    {t("legal.termsTab")}
                  </button>{" "}
                  {t("enrollReg.termsAgreeMid")}{" "}
                  <button
                    type="button"
                    className="policy__link"
                    onClick={(e) => {
                      e.preventDefault();
                      setLegalTab("privacy");
                    }}
                  >
                    {t("legal.privacyTab")}
                  </button>
                  {t("enrollReg.termsAgreePost")}
                </span>
              </label>
            </section>

            {warning && <p className="reg__warning" role="alert">{msg(warning)}</p>}
            <button
              type="button"
              className="reg__primary"
              onClick={submit}
              disabled={sending}
            >
              {sending && <span className="btn-spinner" aria-hidden="true" />}
              {sending ? t("enrollReg.sending") : t("enrollReg.submit")}
            </button>
            <p className="reg__hint reg__hint--center">
              {t("enrollReg.submitNote")}
            </p>
          </>
        )}
      </main>
      {legalTab && (
        <LegalModal
          initialTab={legalTab}
          onClose={() => setLegalTab(null)}
          onAgree={() => {
            setTermsAccepted(true);
            setWarning(null);
            setLegalTab(null);
          }}
        />
      )}
      <Footer />
    </>
  );
}
