import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext";
import { apiRequest, prepareTrialRequest } from "../api/client";
import { useSchoolDay } from "../data/useSchoolDay";
import { TERMS, sundaysByMonth } from "../data/enrollment";
import { grades } from "../data/grades";
import { validEmail, validPhone } from "../data/contact";
import DiscoveryFields from "../components/DiscoveryFields";
import { YARD, options, experiences, trialSubmission } from "./trialData";

export function UnifiedTrialForm() {
  const [query] = useSearchParams();
  const prepared = useRef(false);
  useEffect(() => {
    if (prepared.current) return;
    prepared.current = true;
    prepareTrialRequest();
  }, []);
  const preselected = options.some(item => item.id === query.get("program")) ? query.get("program") : "";
  return <TrialForm key={preselected} initial={preselected}/>;
}

function YesNo({ name, question, onChange }) {
  const { t } = useLanguage();
  return <fieldset className="hc-trial-question">
    <legend>{question}</legend>
    <div className="hc-choices">
      {["yes", "no"].map(value => <label key={value} className="hc-choice">
        <input type="radio" name={name} value={value} required onChange={onChange}/>
        {t("freeTrial."+value)}
      </label>)}
    </div>
  </fieldset>;
}

function TrialPlacement() {
  const { lang, t } = useLanguage();
  const [showMathConsent, setShowMathConsent] = useState(false);
  const zh = lang === "zh";
  return <div className="hc-yard-preferences">
    <section className="hc-choice-field" aria-labelledby="hc-chinese-trial">
      <h3 className="hc-field-title" id="hc-chinese-trial">{zh ? "中文主课试听" : "Chinese Class Trial"}</h3>
      <p>{zh
        ? "孩子将在 Step-In、Step-Up 或 Step-Beyond 其中一个班随班试听 15–20 分钟。经您同意，老师会在接下来的 20 分钟为孩子做中文分班测评。"
        : "Your child will join a Step-In, Step-Up, or Step-Beyond Chinese class for 15–20 minutes. With your permission, a teacher will then spend 20 minutes assessing your child’s Chinese level."}</p>
      <YesNo name="chinesePlacementConsent" question={zh
        ? "您是否同意老师为孩子进行中文分班测评？"
        : "May we give your child a Chinese placement assessment?"}/>
    </section>
    <section className="hc-choice-field" aria-labelledby="hc-math-interest">
      <h3 className="hc-field-title" id="hc-math-interest">{t("freeTrial.step4")}</h3>
      <YesNo name="math" question={t("freeTrial.step4Question")}
        onChange={event => setShowMathConsent(event.target.value === "yes")}/>
      {showMathConsent && <YesNo name="mathPlacementConsent" question={zh
        ? "您是否同意老师为孩子进行数学分班测评？"
        : "May we give your child a math placement assessment?"}/>}
    </section>
  </div>;
}

function TrialForm({ initial }) {
  const { lang, t, tDate } = useLanguage();
  const c = (en,zh) => lang === "zh" ? zh : en;
  const [program,setProgram] = useState(initial);
  const [discovery, setDiscovery] = useState({});
  const [date,setDate] = useState("");
  const [sending,setSending] = useState(false);
  const inFlight = useRef(false);
  const [status,setStatus] = useState("");
  const [confirmation,setConfirmation] = useState(null);
  const isYard = program === YARD;
  const groups = sundaysByMonth(TERMS[0],useSchoolDay());
  const eligible = groups.flatMap(group => group.dates).filter(day => !day.unavailable);
  const yardClosed = isYard && !eligible.length;
  const preview = import.meta.env.MODE === "hc-preview";

  function changeProgram(e) {
    setProgram(e.target.value); setDate(""); setStatus("");
  }
  async function submit(e) {
    e.preventDefault();
    if (inFlight.current || yardClosed) return;
    if (!options.some(item => item.id === program)) return setStatus("program");
    if (isYard && !eligible.some(day => day.iso === date)) return setStatus("date");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (!data.parentName.trim() || !data.childName.trim()) return setStatus("fields");
    data.email = data.email.trim();
    data.phone = data.phone.trim().replace(/[\u00a0\u202f\u3000]/g, " ");
    if (!validEmail(data.email)) {
      e.currentTarget.elements.namedItem("email").focus();
      return setStatus("email");
    }
    if ((isYard || data.phone) && !validPhone(data.phone)) {
      e.currentTarget.elements.namedItem("phone").focus();
      return setStatus("phone");
    }
    if (preview) { setStatus("preview"); return; }
    // Lock immediately, including a second submit before React disables the form.
    inFlight.current = true;
    setSending(true); setStatus("");
    try {
      const {endpoint,payload} = trialSubmission({...data, discovery},program,date);
      await apiRequest(endpoint,{method:"POST",body:JSON.stringify(payload)});
      setConfirmation({program,date:isYard ? date : ""});
    } catch { setStatus("error"); }
    finally { inFlight.current = false; setSending(false); }
  }
  if (confirmation) {
    const choice = options.find(item => item.id === confirmation.program);
    return <section className="hc-panel hc-form hc-trial-success" role="status">
      <h2>{c("Request received!", "申请已收到！")}</h2>
      <p><strong>{c(choice.en,choice.zh)}</strong>{confirmation.date && <> · {tDate(confirmation.date,{year:"numeric",month:"long",day:"numeric"})}</>}</p>
      <p>{c("Our team will contact you to confirm availability and arrange the trial. Your class is not booked until we confirm the date.", "老师会联系您确认名额并安排试听，日期确认后预约才算完成。")}</p>
      <Link to="/programs" className="hc-button hc-green">{c("Explore Programs","查看课程")}</Link>
    </section>;
  }
  return <form className="hc-panel hc-form hc-unified-trial" onSubmit={submit}>
    <h2>{c("Trial Class Request","试听申请")}</h2>
    {preview && <p className="hc-notice">{c("Interactive preview only. Use sample details. Nothing will be submitted.","交互效果预览，请使用测试信息。不会提交任何数据。")}</p>}
    <fieldset disabled={sending} className="hc-trial-fields">
      <label>{c("Program or location","课程或教学点")}<select name="program" required value={program} onChange={changeProgram}>
        <option value="">{c("Choose an option","请选择")}</option>
        {options.map(item => <option key={item.id} value={item.id}>{c(item.en,item.zh)}</option>)}
      </select></label>
      {yardClosed ? <p role="status" className="hc-notice">
        {c("No Sunday trial dates are available at The Yard. Choose another option or ", "The Yard 暂无可选的周日试听日期。您可以更换课程或")}
        <a href="mailto:hello.nihao.chinese@gmail.com">{c("contact us", "联系我们")}</a>.
      </p> : <>
      {program && <p className="hc-notice">{isYard ? c("Choose a Sunday trial date below. Our team will confirm the class arrangement based on your child’s information.","请在下方选择一个周日试听日期，老师将根据孩子的情况确认课程安排。") : c("Our team will contact you within one business day to arrange a date. This is a request, not a confirmed reservation.","我们将在一个工作日内与您联系安排试听日期。本表单为申请，并非已确认预约。")}</p>}
      <div className="hc-form-grid">
        <label>{c("Parent / guardian name","家长姓名")}<input name="parentName" required maxLength={100} autoComplete="name"/></label>
        <label>{c("Email","邮箱")}
          <input name="email" type="email" required maxLength={254} autoComplete="email"
            aria-invalid={status==="email" || undefined} aria-describedby={status==="email" ? "hc-trial-email-error" : undefined}
            onChange={() => status==="email" && setStatus("")}/>
          {status==="email" && <span id="hc-trial-email-error" className="hc-error" role="alert">{c("Enter a valid email address.","请输入有效的电子邮箱地址。")}</span>}
        </label>
        <label>{isYard ? c("Phone","联系电话") : c("Phone (optional)","电话（选填）")}
          <input name="phone" type="tel" required={isYard} maxLength={40} autoComplete="tel"
            aria-invalid={status==="phone" || undefined} aria-describedby={status==="phone" ? "hc-trial-phone-error" : undefined}
            onChange={() => status==="phone" && setStatus("")}/>
          {status==="phone" && <span id="hc-trial-phone-error" className="hc-error" role="alert">{c("Enter a phone number with 7 to 15 digits.","请输入包含 7 至 15 位数字的电话号码。")}</span>}
        </label>
        <label>{c("Child’s first name","孩子名字")}<input name="childName" required maxLength={100}/></label>
        {program === "silver-spring"
          ? <label key="months">{t("enrollPersonalized.ageMonths")}<input name="ageMonths" type="number" min="6" max="36" step="1" inputMode="numeric" required/></label>
          : <label key="years">{c("Child’s age","孩子年龄")}<input name="age" type="number" min="1" max="18" step="1" required/></label>}
        {isYard && <label>{c("Child’s current grade","孩子目前的年级")}
          <select name="grade" required defaultValue="">
            <option value="">{t("enrollDates.gradePlaceholder")}</option>
            {grades.map(([en,zh]) => <option key={en} value={en}>{c(en,zh)}</option>)}
          </select>
        </label>}
        {isYard && <label className="hc-trial-experience">{t("freeTrial.experience")}<select name="experience" required defaultValue=""><option value="">{t("freeTrial.experienceSelect")}</option>{experiences.map(([id,key]) => <option key={id} value={id}>{t("freeTrial."+key)}</option>)}</select></label>}
      </div>
      {isYard && <div className="hc-yard-fields">
        <TrialPlacement/>
        <fieldset className="hc-date-field" aria-labelledby="hc-trial-date"><h3 className="hc-field-title" id="hc-trial-date">{t("freeTrial.step5")}</h3>
          <p>{t("freeTrial.dateHint")}</p>
          {groups.map(group => <div className="hc-trial-month" key={group.month}><h3>{tDate(group.dates[0].iso,{year:"numeric",month:"long"})}</h3><div className="hc-trial-dates">{group.dates.map(day => <label key={day.iso} className={"hc-date-choice"+(date===day.iso?" hc-date-selected":"")+(day.unavailable?" hc-date-disabled":"")}><input type="radio" name="date" value={day.iso} disabled={!!day.unavailable} checked={date===day.iso} onChange={() => {setDate(day.iso);setStatus("");}}/><span>{tDate(day.iso,{month:"short",day:"numeric"})}{day.unavailable && <small>{t("freeTrial.dateUnavailable")}</small>}</span></label>)}</div></div>)}
        </fieldset>
      </div>}
      <DiscoveryFields value={discovery} onChange={setDiscovery}/>
      <label>{c("Learning experience / notes (optional)","学习经历或备注（选填）")}<textarea name="notes" maxLength={1000} rows={4}/></label>
      <p className="hc-small hc-muted">{c("We use your information to respond to this request.","我们使用您提供的信息处理本次申请。")} <Link to="/Terms">{c("Terms","条款")}</Link></p>
      <button className="hc-button" disabled={sending} type="submit">{sending ? c("Submitting…","提交中…") : c("Submit Trial Request →","提交试听申请 →")}</button>
      {sending && <p role="status" className="hc-notice">{c("Please keep this page open. You only need to submit once.", "请保持页面打开，无需重复提交。")}</p>}
      {status==="date" && <p role="alert" className="hc-error">{t("freeTrial.warnDate")}</p>}
      {status==="program" && <p role="alert" className="hc-error">{c("Please choose a program or location.","请选择课程或教学点。")}</p>}
      {status==="fields" && <p role="alert" className="hc-error">{c("Please complete the required parent and child information.","请填写必填的家长和孩子信息。")}</p>}
      {status==="preview" && <p role="status">{c("The form is ready for submission. Preview mode does not send any data.","表单填写完成。预览模式不会发送任何数据。")}</p>}
      {status==="error" && <p role="alert" className="hc-error">{c("We couldn’t submit your request. Please try again, or email hello.nihao.chinese@gmail.com.","暂时无法提交，请重试或发送邮件至 hello.nihao.chinese@gmail.com。")}</p>}
      </>}
    </fieldset>
  </form>;
}
