import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/client";
import { useLanguage } from "../i18n/LanguageContext";
import "./studyTourInterest.css";

const preview = import.meta.env.MODE === "hc-preview";
const mailbox = "hello.nihao.chinese@gmail.com";
const contact = <a href={"mailto:" + mailbox}>{mailbox}</a>;

function Count({ name, label, min }) {
  const { lang } = useLanguage();
  return <label>{label}
    <select name={name} defaultValue="" required>
      <option value="" disabled>{lang === "zh" ? "请选择" : "Select"}</option>
      {Array.from({length: 21 - min}, (_, i) => <option key={i} value={min+i}>{min+i}</option>)}
    </select>
  </label>;
}

export default function StudyTourInterest() {
  const { lang } = useLanguage();
  const c = (en, zh) => lang === "zh" ? zh : en;
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const result = useRef(null);

  useEffect(() => {
    if (receipt) result.current?.focus();
  }, [receipt]);

  async function submit(event) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = data.get("name").trim();
    const email = data.get("email").trim();
    if (!name || !email) {
      form.elements.namedItem(!name ? "name" : "email").focus();
      setError("fields");
      return;
    }
    if (preview) {
      setError("preview");
      return;
    }
    setSending(true);
    setError(null);
    try {
      const response = await apiRequest("/study-tour-interest", {
        method: "POST",
        body: JSON.stringify({
          name, email, language: lang, adults: Number(data.get("adults")),
          children: Number(data.get("children")), notes: data.get("notes").trim(),
          website: data.get("website"),
        }),
      });
      if (response?.success !== true) throw new Error("Save unconfirmed");
      setReceipt({ email, duplicate: response.duplicate, sent: response.emailSent });
    } catch (e) {
      setError(e.status === 400 ? "fields" : "save");
    } finally {
      setSending(false);
    }
  }

  return <section className="hc-tour-interest">
    <div className="hc-wrap hc-interest-grid">
      <header className="hc-interest-intro">
        <Link className="hc-text-link" to="/#china-study-tour">← {c("Back to the tour", "返回游学介绍")}</Link>
        <p className="hc-kicker">{c("SUMMER 2027", "2027 年暑期")}</p>
        <h1>{c("China Study Tour", "中国文旅游学")}</h1>
        <p className="hc-interest-place">{c("Beijing & Shandong", "北京与山东")}</p>
        <p>{c("June–July 2027 · 13 days", "2027 年 6–7 月 · 13 天")}</p>
      </header>
      {receipt ? <div className="hc-panel hc-interest-result" role="status">
        <h2 ref={result} tabIndex={-1}>{receipt.duplicate
          ? c("You’re already on the list", "您已登记过游学意向")
          : c("Thank you for your interest!", "感谢您对游学的关注！")}</h2>
        {receipt.duplicate
          ? <p>{c("We kept the first entry for this email address. To make changes, please contact ", "我们保留了该邮箱首次登记的信息。如需更改，请联系 ")}{contact}{c(".", "。")}</p>
          : <>
            {receipt.sent
              ? <p>{c("We sent a confirmation to ", "登记回执已发至 ")}<strong>{receipt.email}</strong>{c(".", "。")}</p>
              : <p>{c("Your details are saved, but we couldn’t send the confirmation email. There’s no need to submit again. For help, email ", "您的意向已登记成功，但回执邮件未能发出。无需重复登记，如需帮助请联系 ")}{contact}{c(".", "。")}</p>}
            <p>{c("Our team will follow up by email as the itinerary takes shape.", "行程有新进展时，老师会通过邮件与您联系。")}</p>
          </>}
        <Link className="hc-text-link" to="/">{c("Back to homepage", "返回首页")} →</Link>
      </div> : <form className="hc-panel hc-form hc-interest-form" onSubmit={submit} aria-labelledby="hc-interest-title">
        <div>
          <h2 id="hc-interest-title">{c("Family interest form", "家庭游学意向登记")}</h2>
          <p>{c("We’ll email you to confirm your interest and share trip details as plans take shape.", "请留下联系方式。我们会通过邮件与您确认游学意向，并在行程确定后分享具体安排。")}</p>
        </div>
        <fieldset disabled={sending}>
          <label>{c("Contact name", "联系人姓名")}
            <input name="name" autoComplete="name" required maxLength={100}/>
          </label>
          <label>{c("Email address", "联系邮箱")}
            <input type="email" name="email" autoComplete="email" required maxLength={254} pattern=".+@.+[.].+"/>
          </label>
          <div hidden aria-hidden="true">
            <input name="website" type="text" tabIndex={-1} autoComplete="off"/>
          </div>
          <fieldset className="hc-interest-counts">
            <legend>{c("How many people might travel?", "预计有几位同行？")}</legend>
            <div>
              <Count name="adults" min={1} label={c("Adults", "成人")}/>
              <Count name="children" min={0} label={c("Children", "儿童")}/>
            </div>
          </fieldset>
          <label>{c("Questions for us (optional)", "想了解的问题（选填）")}
            <textarea name="notes" maxLength={600} rows={3}/>
          </label>
          <p className="hc-small">{c("This form does not reserve a spot. No payment is required.", "本次登记仅用于了解意向，不预留名额，无需付款。")}</p>
          {error && <p className="hc-interest-error" role="alert">
            {error === "preview" ? c("Preview only. Your information was not submitted.", "当前为预览模式，信息未提交。")
              : error === "fields" ? c("Please check your name, email and other details, then try again.", "请核对姓名、邮箱和其他信息后重试。")
              : <>{c("We couldn’t confirm your submission. Please try again or email ", "暂时无法确认是否已收到您的登记。请重试或发邮件至 ")}{contact}{c(".", "。")}</>}
          </p>}
          <button className="hc-button hc-green" type="submit" disabled={sending}>
            {sending ? c("Sending…", "正在提交…") : c("Join the interest list →", "提交意向登记 →")}
          </button>
        </fieldset>
      </form>}
    </div>
  </section>;
}
