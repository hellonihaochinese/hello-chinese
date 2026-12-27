import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/client";
import { useLanguage } from "../i18n/LanguageContext";
import { TourDestination } from "./HomeOffer";
import "./studyTourInterest.css";

const preview = import.meta.env.MODE === "hc-preview";
const mailbox = "hello.nihao.chinese@gmail.com";
const contact = <a href={"mailto:" + mailbox}>{mailbox}</a>;

function Count({ name, label, min, value, onChange }) {
  const { lang } = useLanguage();
  return <label>{label}
    <select name={name} value={value} onChange={e => onChange(e.target.value)} required>
      <option value="" disabled>{lang === "zh" ? "请选择" : "Select"}</option>
      {Array.from({length: 21 - min}, (_, i) => <option key={i} value={min+i}>{min+i}</option>)}
    </select>
  </label>;
}

function ChildFields({ index, c }) {
  const [grade, setGrade] = useState("");
  return <fieldset className="hc-tour-child">
    <legend>{c("Child " + (index + 1), "孩子 " + (index + 1))}</legend>
    <div>
      <label>{c("Child’s full name", "孩子姓名")}
        <input name={"childName-" + index} autoComplete="off" required maxLength={100} pattern=".*\S.*"/>
      </label>
      <label>{c("Age (years)", "年龄（岁）")}
        <input name={"childAge-" + index} type="number" min="0" max="17" step="1" inputMode="numeric" required/>
      </label>
      <label>{c("Current school", "就读学校")}
        {grade === "not-yet"
          ? <input key="none" value={c("Not yet in school", "尚未入学")} disabled/>
          : <input key="school" name={"childSchool-" + index} autoComplete="off" required maxLength={150} pattern=".*\S.*"/>}
      </label>
      <label>{c("Grade", "年级")}
        <select name={"childGrade-" + index} value={grade} onChange={e => setGrade(e.target.value)} required>
          <option value="" disabled>{c("Select", "请选择")}</option>
          <option value="not-yet">{c("Not yet in school", "尚未入学")}</option>
          <option value="pre-k">{c("Pre-K", "学前班")}</option>
          <option value="k">{c("Kindergarten", "幼儿园大班")}</option>
          {Array.from({length:12}, (_, i) => <option key={i} value={i+1}>{c("Grade " + (i+1), (i+1) + " 年级")}</option>)}
          <option value="other">{c("Other", "其他")}</option>
        </select>
      </label>
    </div>
  </fieldset>;
}

export default function StudyTourInterest() {
  const { lang } = useLanguage();
  const c = (en, zh) => lang === "zh" ? zh : en;
  const [adults, setAdults] = useState("");
  const [children, setChildren] = useState("1");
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
    const phone = data.get("phone").trim();
    if (!name || !email) {
      form.elements.namedItem(!name ? "name" : "email").focus();
      setError("fields");
      return;
    }
    const digits = phone.replace(/\D/g, "").length;
    if (!/^\+?[0-9 ().-]+$/.test(phone) || digits < 7 || digits > 15) {
      form.elements.namedItem("phone").focus();
      setError("phone");
      return;
    }
    if (preview) {
      setError("preview");
      return;
    }
    const childDetails = Array.from({length:Number(children)}, (_, i) => ({
      name: data.get("childName-" + i).trim(),
      age: Number(data.get("childAge-" + i)),
      school: data.get("childSchool-" + i)?.trim() ?? "Not yet in school",
      grade: data.get("childGrade-" + i),
    }));
    setSending(true);
    setError(null);
    try {
      const response = await apiRequest("/study-tour-interest", {
        method: "POST",
        body: JSON.stringify({
          name, email, phone, language: lang, adults: Number(adults),
          children: Number(children), childDetails, notes: data.get("notes").trim(),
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
        <p className="hc-interest-place"><TourDestination/></p>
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
      </div> : <form className="hc-panel hc-form hc-interest-form" onSubmit={submit} onChange={() => setError(null)} aria-labelledby="hc-interest-title">
        <div>
          <h2 id="hc-interest-title">{c("Family interest form", "家庭游学意向登记")}</h2>
          <p>{c("We’ll email you to confirm your interest and share trip details as plans take shape.", "请留下联系方式。我们会通过邮件与您确认游学意向，并在行程确定后分享具体安排。")}</p>
        </div>
        <fieldset disabled={sending}>
          <label>{c("Parent or guardian’s full name", "家长或监护人姓名")}
            <input name="name" autoComplete="name" required maxLength={100} pattern=".*\S.*"/>
          </label>
          <label>{c("Email address", "联系邮箱")}
            <input type="email" name="email" autoComplete="email" required maxLength={254} pattern=".+@.+[.].+"/>
          </label>
          <label>{c("Phone number", "联系电话")}
            <input type="tel" name="phone" autoComplete="tel" required maxLength={30}
              aria-invalid={error === "phone"} aria-describedby={error === "phone" ? "hc-tour-phone-error" : undefined}/>
            {error === "phone" && <span id="hc-tour-phone-error" role="alert" className="hc-interest-error">
              {c("Enter a phone number with 7 to 15 digits.", "请输入含 7 至 15 位数字的电话号码。")}
            </span>}
          </label>
          <div hidden aria-hidden="true">
            <input name="website" type="text" tabIndex={-1} autoComplete="off"/>
          </div>
          <fieldset className="hc-interest-counts">
            <legend>{c("How many people might travel?", "预计有几位同行？")}</legend>
            <div>
              <Count name="adults" min={1} value={adults} onChange={setAdults} label={c("Adults (18+)", "成人（18 岁起）")}/>
              <Count name="children" min={0} value={children} onChange={setChildren} label={c("Children (0–17)", "孩子（0–17 岁）")}/>
            </div>
            <p className="hc-tour-total" aria-live="polite">
              {c("Total travelers", "家庭出行总人数")} <strong>{adults ? Number(adults) + Number(children) : "—"}</strong>
            </p>
          </fieldset>
          {Array.from({length:Number(children)}, (_, i) => <ChildFields key={i} index={i} c={c}/>)}
          <label>{c("Questions for us (optional)", "想了解的问题（选填）")}
            <textarea name="notes" maxLength={600} rows={3}/>
          </label>
          <p className="hc-small">{c("This form does not reserve a spot. No payment is required.", "本次登记仅用于了解意向，不预留名额，无需付款。")}</p>
          {error && error !== "phone" && <p className="hc-interest-error" role="alert">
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
