import { useSchoolDay } from "../data/useSchoolDay";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext";
import { apiRequest } from "../api/client";
import { celebrationOpen, familyRegistration } from "./celebration";

const contact = <a href="mailto:hello.nihao.chinese@gmail.com">hello.nihao.chinese@gmail.com</a>;

export function LunarNewYearForm() {
  const { lang } = useLanguage();
  const c = (en, zh) => lang === "zh" ? zh : en;
  const [childCount, setChildCount] = useState("1");
  const [enrollment, setEnrollment] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const message = useRef(null);
  const preview = import.meta.env.MODE === "hc-preview";
  const open = celebrationOpen(useSchoolDay()) && problem !== 410;
  const admission = due => due
    ? c("$20 per family", "每户 20 美元")
    : c("Free for enrolled families", "已注册家庭免费");

  async function submit(event) {
    event.preventDefault();
    if (sending || preview || !open) return;
    const payload = familyRegistration(new FormData(event.currentTarget), lang);
    setSending(true);
    setProblem(null);
    try {
      const result = await apiRequest("/lunar-new-year-registration", {
        method: "POST", body: JSON.stringify(payload),
      });
      if (result?.registered !== true || ![0, 20].includes(result.admissionDue)) {
        throw new Error("Registration not confirmed");
      }
      setReceipt({ adults: payload.adults, children: payload.children.length,
        due: result.admissionDue, sent: result.emailSent });
    } catch (err) {
      setProblem(err.status || 500);
    } finally {
      setSending(false);
      requestAnimationFrame(() => message.current?.focus());
    }
  }

  if (receipt || !open) return (
    <section className="hc-wrap hc-festival hc-festival-result">
      <div role="status" tabIndex={-1} ref={message} className="hc-panel">
        {receipt ? <>
          <h2>{c("Your family is registered!", "全家报名成功！")}</h2>
          <p>{c("Adults", "成人")} {receipt.adults} · {c("Children", "孩子")} {receipt.children}</p>
          <p><strong>{admission(receipt.due)}</strong></p>
          {receipt.due > 0 && <p>{c("The $20 family fee is still due. Please email us for payment details.", "本次报名尚未扣款，请发邮件联系我们了解如何支付 20 美元的家庭入场费。")}</p>}
          <p>{receipt.sent
            ? c("We’ve sent a confirmation email. We look forward to celebrating with you!", "确认邮件已发送。期待与您全家一起过年！")
            : c("Your registration is saved, but we couldn’t send the confirmation email. Please contact us if you need a copy.", "报名已保存，但确认邮件未能发出。如需确认信息，请联系我们。")}</p>
        </> : <h2>{c("Registration has closed.", "报名已结束。")}</h2>}
        <p>{c("Questions or changes? Email ", "如有疑问或需要更改信息，请联系 ")}{contact}</p>
        <Link className="hc-button hc-green" to="/#cultural-events">{c("Back to Cultural Events", "返回文化活动")}</Link>
      </div>
    </section>
  );

  return <section className="hc-wrap hc-festival">
    <aside className="hc-panel hc-festival-notes">
      <h2>{c("What’s included", "活动礼遇")}</h2>
      <p>{c("Every family will take home a Hello Chinese Year of the Goat gift bag.", "每个到场家庭都将收到一份你好中文羊年大礼包。")}</p>
      <p>{c("Sample Chinese snacks and drinks and join the cultural activities at no extra cost.", "欢迎全家免费品尝中国零食和饮品，参与现场文化活动。")}</p>
      <h3>{c("Family admission", "家庭入场费")}</h3>
      <p>{c("Enrolled Hello Chinese families attend free. Guest families pay $20 in total, including all children and adults.", "你好中文已注册家庭免费参加。其他家庭每户共 20 美元，已包含所有随行成人和孩子。")}</p>
      <p className="hc-small">{c("Already said yes when enrolling for Sunday classes? You’re on the guest list and don’t need to register again.", "如果您已在周日课程报名时选择参加春节活动，无需重复报名。")}</p>
      <p className="hc-small">{c("For changes, email ", "如需修改，请联系 ")}{contact}</p>
    </aside>

    <form className="hc-panel hc-form" onSubmit={submit} aria-busy={sending}
      onChange={() => problem && setProblem(null)}>
      <fieldset disabled={sending} className="hc-trial-fields">
        <legend>{c("Family registration", "家庭报名")}</legend>
        <label>{c("Parent or guardian’s full name", "家长或监护人姓名")}
          <input name="parentName" autoComplete="name" required maxLength={100} pattern=".*\S.*"/>
        </label>
        <div className="hc-form-grid">
          <label>{c("Email address", "电子邮箱")}
            <input type="email" name="email" autoComplete="email" required maxLength={254} pattern=".+@.+\..+"/>
          </label>
          <label>{c("Phone number", "联系电话")}
            <input type="tel" name="phone" autoComplete="tel" required maxLength={40}
              pattern="(?=(?:\D*\d){7,15}\D*$)\+?[0-9 .\(\)\-]+"
              title={c("Enter a phone number with 7 to 15 digits.", "请输入 7 至 15 位数字的电话号码。")}/>
          </label>
        </div>
        <div className="hc-form-grid hc-festival-counts">
          <label>{c("Adults attending", "参加的成人数")}
            <input type="number" name="adults" inputMode="numeric" required min="0" max="999" step="1" defaultValue="1"/>
          </label>
          <label>{c("Children attending", "参加的孩子数")}
            <input type="number" name="childCount" inputMode="numeric" required min="1" max="50" step="1" value={childCount}
              onChange={event => setChildCount(event.target.value)}/>
          </label>
        </div>
        {Array.from({ length: Math.min(50, Math.max(1, Number(childCount))) }, (_, i) =>
          <fieldset className="hc-festival-child" key={i}>
            <legend>{c("Child ", "孩子 ")}{i + 1}</legend>
            <label>{c("Child’s full name", "孩子姓名")}
              <input name={"name-" + i} autoComplete="off" required maxLength={100} pattern=".*\S.*"/>
            </label>
            <label>{c("Age", "年龄")}
              <input type="number" name={"age-" + i} required min="0" max="18" step="any" inputMode="decimal"/>
            </label>
            <label>{c("Grade", "年级")}
              <input name={"grade-" + i} required maxLength={50} pattern=".*\S.*"
                placeholder={c("Pre-K, 1st, not yet in school…", "如学前班、一年级、未入学")}/>
            </label>
          </fieldset>
        )}
        <fieldset className="hc-festival-status">
          <legend>{c("Is your family currently enrolled in Hello Chinese?", "您家目前是否已在你好中文注册课程？")}</legend>
          <div>
            {["yes", "no"].map(value => <label key={value}>
              <input type="radio" name="enrolled" value={value} required checked={enrollment === value}
                onChange={() => setEnrollment(value)}/>
              {value === "yes" ? c("Yes, enrolled", "是，已注册") : c("No, visiting", "否，访客家庭")}
            </label>)}
          </div>
        </fieldset>
        <div className="hc-festival-price" aria-live="polite">
          <span>{c("Admission", "入场费")}</span>
          <strong>{enrollment ? admission(enrollment === "no") : c("Select an option above", "请选择注册状态")}</strong>
        </div>
        {enrollment === "no" && <p className="hc-small">{c("The $20 family fee is due separately. This form does not collect payment.", "每户 20 美元的入场费需另行支付，提交此表不会扣款。")}</p>}
        {preview && <p className="hc-notice">{c("Registration is disabled in this preview.", "预览模式下无法提交报名。")}</p>}
        {problem && <div className="hc-error" role="alert" ref={message} tabIndex={-1}>
          {problem === 409
            ? c("We already have an RSVP for this family. For changes, contact ", "系统已有您家的报名记录。如需修改，请联系 ")
            : problem === 400
              ? c("Please check all family details and try again. For help, contact ", "请核对家庭信息后重新提交。如需帮助，请联系 ")
              : c("We couldn’t confirm your registration. Please try again or contact ", "目前无法确认报名。请稍后重试或联系 ")}
          {contact}
        </div>}
        <button className="hc-button" type="submit" disabled={sending || preview}>
          {sending ? c("Submitting…", "正在提交…") : c("Register My Family", "提交家庭报名")} →
        </button>
      </fieldset>
    </form>
  </section>;
}
