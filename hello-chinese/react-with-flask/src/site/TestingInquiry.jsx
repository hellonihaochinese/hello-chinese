import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/client";
import { useLanguage } from "../i18n/LanguageContext";
import "./testingInquiry.css";

const preview = import.meta.env.MODE === "hc-preview";
const mailbox = "hello.nihao.chinese@gmail.com";
const contact = <a href={"mailto:" + mailbox}>{mailbox}</a>;

function Choices({ name, label, options, initial, onChange }) {
  return <fieldset className="hc-inquiry-choice">
    <legend>{label}</legend>
    <div>{options.map(([value, text]) =>
      <label key={value}>
        <input type="radio" name={name} value={value} defaultChecked={initial === value}
          onChange={() => onChange?.(value)} required/>
        {text}
      </label>
    )}</div>
  </fieldset>;
}

function BackgroundQuestion({ self, c, invalid }) {
  const [program, setProgram] = useState("");
  return <>
    <Choices name="program" onChange={setProgram} options={[["yes", c("Yes", "是")], ["no", c("No", "否")]]}
      label={self
        ? c("Are you currently majoring in Chinese?", "您目前就读的是中文专业吗？")
        : c("Is your child currently enrolled in a Chinese immersion program?", "您的孩子目前在读中文沉浸式课程吗？")}/>
    {program === "yes" && <label className="hc-inquiry-wide">
      {c("Please share more information", "请补充说明")}
      <span className="hc-inquiry-hint" id="hc-program-hint">{self
        ? c("Tell us about your Chinese major and the courses you’ve taken.", "请简要介绍您的专业方向和修过的中文课程。")
        : c("Tell us about the program and how often your child learns in Chinese.", "请简单介绍孩子的沉浸式课程，以及每周用中文上课的时间。")}</span>
      <textarea name="programDetails" rows={3} maxLength={500} required aria-invalid={invalid}
        aria-describedby={invalid ? "hc-program-hint hc-program-error" : "hc-program-hint"}/>
      {invalid && <span id="hc-program-error" role="alert" className="hc-inquiry-error">
        {c("Please add a few details about the program.", "请填写有关课程或专业的简要说明。")}
      </span>}
    </label>}
  </>;
}

function Level({ exam, c }) {
  const yct = exam === "yct";
  const title = yct ? "YCT" : "HSK";
  return <label className="hc-inquiry-wide">{title}{c(" level", " 意向级别")}
    <select name="level" defaultValue="unsure" required>
      <option value="unsure">{c("Help me choose a level", "请老师推荐级别")}</option>
      {Array.from({ length: yct ? 4 : 6 }, (_, i) => i + 1).map(n =>
        <option key={n} value={n}>{title} {c("Level " + n, n + " 级")}</option>
      )}
      {yct ? <>
        <option value="speaking-basic">{c("YCT Speaking · Elementary", "YCT 初级口试")}</option>
        <option value="speaking-intermediate">{c("YCT Speaking · Intermediate", "YCT 中级口试")}</option>
      </> : <option value="7-9">{c("HSK Levels 7–9", "HSK 七至九级")}</option>}
    </select>
  </label>;
}

function Receipt({ receipt, c }) {
  const heading = useRef(null);
  useEffect(() => {
    heading.current.focus({ preventScroll: true });
    heading.current.scrollIntoView({ block: "center" });
  }, []);
  return <div className="hc-panel hc-inquiry-receipt" role="status">
    <h1 ref={heading} tabIndex={-1}>{c("We received your inquiry", "已收到您的考试咨询")}</h1>
    {receipt.duplicate
      ? <p>{c("Your original request is on file. We haven’t sent another email.", "您的申请已保存，系统没有重复发送邮件。")}</p>
      : receipt.emailSent
        ? <p>{c("We sent a confirmation to ", "确认邮件已发至 ")}<strong>{receipt.email}</strong>{c(".", "。")}</p>
        : <p>{c("We saved your inquiry but couldn’t send your confirmation email. You don’t need to submit again.", "申请已保存，确认邮件暂时未能发出。无需再次提交。")}</p>}
    <p>{receipt.placement
      ? c("We’ll contact you to arrange a short assessment. A teacher will then recommend an exam and level.",
          "老师会与您联系，安排简短的中文水平测评，并根据结果推荐考试类别和级别。")
      : c("We’ll follow up with you about the exam and next steps.", "老师会与您联系，解答考试问题并介绍后续安排。")}</p>
    <p>{c("We’ll confirm the exact exam fee with you before registration.", "老师会在正式报考前与您确认具体考试费用。")}</p>
    <p>{c("For changes or questions, email ", "如需更改信息或咨询，请联系 ")}{contact}{c(".", "。")}</p>
    <Link to="/yct-hsk" className="hc-text-link">← {c("Back to YCT & HSK", "返回 YCT 与 HSK 介绍")}</Link>
  </div>;
}

export default function TestingInquiry() {
  const { lang } = useLanguage();
  const c = (en, zh) => lang === "zh" ? zh : en;
  const [contactType, setContactType] = useState("parent");
  const [exam, setExam] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState(null);
  const attempt = useRef(null);
  const self = contactType === "self";

  async function submit(event) {
    event.preventDefault();
    if (sending || receipt) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    const data = {
      contactType, parentName: values.parentName.trim(), email: values.email.trim(),
      phone: values.phone.trim(), studentName: (self ? values.parentName : values.studentName).trim(),
      grade: values.grade, years: values.years,
      program: values.program, programDetails: values.programDetails?.trim() ?? "",
      exam, level: values.level || "unsure", placement: values.placement, notes: values.notes.trim(),
    };
    if (!data.parentName || !data.studentName) {
      const field = !data.parentName ? "parentName" : "studentName";
      form.elements.namedItem(field).focus();
      return setError(field);
    }
    const digits = data.phone.replace(/\D/g, "").length;
    if (!/^\+?[0-9 ().-]+$/.test(data.phone) || digits < 7 || digits > 15) {
      form.elements.namedItem("phone").focus();
      return setError("phone");
    }
    if (data.program === "yes" && !data.programDetails) {
      form.elements.namedItem("programDetails").focus();
      return setError("programDetails");
    }
    if (preview) return setError("preview");
    setSending(true);
    setError("");
    try {
      // Retry the same saved request even if the display language changed in between.
      const key = JSON.stringify(data);
      if (attempt.current?.key !== key) {
        attempt.current = { key, body: JSON.stringify({ ...data, lang, requestId: crypto.randomUUID() }) };
      }
      const response = await apiRequest("/testing-inquiry", { method: "POST", body: attempt.current.body });
      if (response?.success !== true) throw new Error("Unconfirmed inquiry");
      attempt.current = null;
      setReceipt({ email: data.email, placement: data.placement === "yes",
        emailSent: response.emailSent, duplicate: response.duplicate });
    } catch (e) {
      setError(e.status === 400 ? "fields" : e.status === 409 ? "conflict" : "save");
    } finally {
      setSending(false);
    }
  }

  const messages = {
    name: c("Please enter a full name.", "请填写完整姓名。"),
    phone: c("Enter a phone number with 7 to 15 digits, including the area code.", "请填写包含区号在内共 7 至 15 位数字的电话号码。"),
    fields: c("Check the contact details and your selections, then try again.", "请核对联系方式和所选项目后重新提交。"),
    preview: c("Preview only. No information was sent.", "当前为预览模式，信息未发出。"),
    conflict: <>{c("We have a different request on file. Please contact ", "已有一份不同的申请，请联系 ")}{contact}{c(".", "。")}</>,
    save: <>{c("We couldn’t confirm your submission. Please try again or email ", "暂时无法确认提交结果，请重试或发邮件至 ")}{contact}{c(".", "。")}</>,
  };

  return <div className="hc-inquiry">
    <div className="hc-wrap">
      <nav className="hc-crumb" aria-label={c("Breadcrumb", "当前位置")}>
        <Link to="/">{c("Home", "首页")}</Link> / <Link to="/yct-hsk">{c("YCT & HSK", "YCT 与 HSK")}</Link> / <span aria-current="page">{c("Testing Inquiry", "考试咨询")}</span>
      </nav>
      {receipt ? <Receipt receipt={receipt} c={c}/> : <>
        <h1>{c("YCT & HSK Testing Inquiry", "YCT 与 HSK 考试咨询")}</h1>
        <p>{c("Tell us about your Chinese studies or your child’s. A short placement assessment with a Hello Chinese teacher can help you choose the right exam and level.",
          "请介绍一下学习者的中文学习情况。如果不确定适合哪种考试或级别，可申请由你好中文老师进行一次简短的水平测评。")}</p>
        <form className="hc-panel hc-form" onSubmit={submit} aria-busy={sending} onChange={() => setError("")}>
          <fieldset disabled={sending}>
            <legend><span aria-hidden="true">1</span>{c("Contact information", "联系方式")}</legend>
            <div className="hc-inquiry-fields">
              <Choices name="contactType" label={c("Who is this inquiry for?", "您想为谁咨询？")}
                initial="parent" onChange={setContactType} options={[["parent", c("My child", "孩子")], ["self", c("Myself", "我自己")]]}/>
              <label className="hc-inquiry-wide">{self ? c("Your full name", "您的姓名") : c("Parent or guardian’s full name", "家长或监护人姓名")}
                <input name="parentName" autoComplete="name" required maxLength={100} aria-invalid={error === "parentName"}/>
                {error === "parentName" && <span className="hc-inquiry-error" role="alert">{messages.name}</span>}
              </label>
              <label>{c("Email address", "邮箱")}
                <input type="email" name="email" autoComplete="email" required maxLength={254} pattern=".+@.+[.].+"/>
              </label>
              <label>{c("Phone number", "联系电话")}
                <input type="tel" name="phone" autoComplete="tel" required maxLength={30} aria-invalid={error === "phone"}/>
                {error === "phone" && <span className="hc-inquiry-error" role="alert">{messages.phone}</span>}
              </label>
            </div>
          </fieldset>
          <fieldset disabled={sending}>
            <legend><span aria-hidden="true">2</span>{c("Learning background", "中文学习情况")}</legend>
            <div className="hc-inquiry-fields">
              {!self && <label>{c("Student’s full name", "学生姓名")}
                <input name="studentName" autoComplete="off" required maxLength={100} aria-invalid={error === "studentName"}/>
                {error === "studentName" && <span className="hc-inquiry-error" role="alert">{messages.name}</span>}
              </label>}
              <label>{c("Grade or education level", "年级或学习阶段")}
                <select name="grade" defaultValue="" required>
                  <option value="" disabled>{c("Select a grade or level", "请选择")}</option>
                  <option value="pre-k">{c("Pre-K", "学前班")}</option>
                  <option value="k">{c("Kindergarten", "幼儿园大班")}</option>
                  {Array.from({ length: 12 }, (_, i) => i+1).map(n =>
                    <option key={n} value={n}>{c("Grade " + n, n + " 年级")}</option>)}
                  <option value="college">{c("College or university", "大学或研究生")}</option>
                  <option value="adult">{c("Adult learner", "成人学习者")}</option>
                  <option value="other">{c("Other", "其他")}</option>
                </select>
              </label>
              <label className={self ? undefined : "hc-inquiry-wide"}>{c("Years of Chinese study", "中文学习年限")}
                <select name="years" defaultValue="" required>
                  <option value="" disabled>{c("Select a duration", "请选择学习年限")}</option>
                  <option value="0">{c("No prior study", "未学过中文")}</option>
                  <option value="lt1">{c("Less than 1 year", "不满 1 年")}</option>
                  {Array.from({ length: 9 }, (_, i) => i + 1).map(n =>
                    <option key={n} value={n}>{c(n === 1 ? "1 year" : n + " years", n + " 年")}</option>)}
                  <option value="10+">{c("10 years or more", "10 年及以上")}</option>
                </select>
              </label>
              <BackgroundQuestion key={contactType} self={self} c={c} invalid={error === "programDetails"}/>
            </div>
          </fieldset>
          <fieldset disabled={sending}>
            <legend><span aria-hidden="true">3</span>{c("Exam and placement", "考试意向与水平测评")}</legend>
            <div className="hc-inquiry-fields">
              <Choices name="exam" label={c("Which exam are you interested in?", "您想了解哪项考试？")} onChange={setExam}
                options={[["yct","YCT"], ["hsk","HSK"], ["unsure",c("Not sure yet", "暂不确定")]]}/>
              {(exam === "yct" || exam === "hsk") && <Level exam={exam} key={exam} c={c}/>}
              <Choices name="placement" label={c("Would you like a short placement assessment?", "需要老师进行简短的中文水平测评吗？")}
                options={[["yes",c("Yes, please contact me", "需要，请联系我")], ["no",c("No, just exam information", "只咨询考试信息")]]}/>
              <label className="hc-inquiry-wide">{c("Questions or notes (optional)", "问题或补充信息（选填）")}
                <textarea name="notes" maxLength={500} rows={3}
                  placeholder={c("Share past exam levels, learning goals or times that work for an assessment.", "可填写已考级别、学习目标或方便参加测评的时段。")}/>
              </label>
            </div>
          </fieldset>
          <div className="hc-inquiry-submit">
            <p className="hc-inquiry-fees">
              <strong>{c("Exam fees", "考试费用")}</strong>
              {c("Fees vary by exam and level. Our team will confirm the exact fee with you before registration. No payment is due when you submit this inquiry.",
                "YCT 和 HSK 均收取考试费，费用因考试类别和级别而异。老师会在正式报考前与您确认具体金额。提交咨询时无需付款。")}
            </p>
            <p>{c("We’ll email you a confirmation when we receive your inquiry. Exam registration and assessment times are confirmed separately.",
              "提交后，您会收到咨询回执邮件。正式报考和测评时间需另行确认。")}</p>
            {error && messages[error] && <p className="hc-inquiry-error" role="alert">{messages[error]}</p>}
            <button className="hc-button" type="submit" disabled={sending}>
              {sending ? c("Submitting…", "正在提交…") : c("Submit Inquiry →", "提交考试咨询 →")}
            </button>
          </div>
        </form>
      </>}
    </div>
  </div>;
}
