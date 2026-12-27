import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext";
import { apiRequest } from "../api/client";
import NavBar from "../components/NavBar";
import PlacementFields from "./PlacementFields.jsx";
import { placementErrors, placementPayload } from "./placementFields.js";
import { selectedSession, sessionLabel } from "./placementSchedule";
import { usePlacementCopy, useSessions } from "./placementHooks";
import { CalendarIcon, SessionPicker } from "./Placement";

const preview = import.meta.env.MODE === "hc-preview";
const address = "700 Pennsylvania Ave. SE, Washington, DC 20003";
const contact = <a href="mailto:hello.nihao.chinese@gmail.com">hello.nihao.chinese@gmail.com</a>;

function Receipt({ receipt, onRestart }) {
  const { lang } = useLanguage();
  const c = usePlacementCopy();
  const { session, child, math, duplicate, sent } = receipt;
  return <div className="hc-panel hc-placement-panel hc-placement-result">
    <p className="hc-kicker">SPRING PLACEMENT DAYS · RSVP</p>
    <h1 tabIndex={-1}>{duplicate ? c("You’re already booked!", "您已预约此场次") : c("You're booked!", "预约成功")}</h1>
    <p><strong>{child}</strong> · {sessionLabel(session, lang)}</p>
    <p>The Yard · Eastern Market<br/>{address}</p>
    <p>{duplicate ? c("We kept your original reservation. Please refer to your first confirmation for placement details.", "我们保留了您原来的预约，具体项目请以首次预约为准。")
      : math ? c("Chinese and math placement", "中文和数学分班评估") : c("Chinese placement only", "仅参加中文分班评估")}</p>
    {!duplicate && <p>{sent ? c("We’ve sent a confirmation to your email address.", "确认邮件已发送至您的邮箱。")
      : c("Your reservation is saved, but the confirmation email could not be sent. Please contact us for a copy.", "预约已保存，但确认邮件未发出。请联系我们补发。")}</p>}
    <p>{c("To reschedule or cancel, reply to the confirmation email or contact ", "如需改期或取消，请回复确认邮件或联系 ")}{contact}</p>
    <button className="hc-button" type="button" onClick={onRestart}>{c("Register another child", "为另一个孩子预约")}</button>
    <Link className="hc-button hc-outline" to="/">{c("Back to homepage", "返回首页")}</Link>
  </div>;
}

export default function PlacementPage() {
  const { lang } = useLanguage();
  const c = usePlacementCopy();
  const sessions = useSessions();
  const [params, setParams] = useSearchParams();
  const selected = selectedSession(params, sessions);
  const [editing, setEditing] = useState(!selected);
  const [values, setValues] = useState({});
  const [attempted, setAttempted] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const main = useRef(null);
  const busy = useRef(false);
  const errors = attempted ? placementErrors(values, lang) : {};
  if (problem === "placement_test_email") {
    errors.email = c("This test site only accepts the designated test email. Check the address and try again.",
                     "测试站只接受指定的测试邮箱。请检查邮箱地址后再提交。");
  }
  const focus = selector => requestAnimationFrame(() => {
    const target = main.current?.querySelector(selector);
    target?.focus({preventScroll:true});
    target?.scrollIntoView({block:"center"});
  });

  function restart() {
    setReceipt(null);
    setValues({});
    setParams({}, {replace:true});
    setEditing(true);
    setAttempted(false);
    setProblem(null);
    focus("h1");
  }

  async function submit(e) {
    e.preventDefault();
    if (busy.current) return;
    setAttempted(true);
    setProblem(null);
    if (!selected || Object.keys(placementErrors(values, lang)).length) {
      focus('[aria-invalid="true"]');
      return;
    }
    if (selected.start <= Date.now()) {
      setProblem(410);
      setEditing(true);
      focus(".hc-placement-problem");
      return;
    }
    if (preview) {
      setProblem("preview");
      focus(".hc-placement-problem");
      return;
    }
    busy.current = true;
    setSending(true);
    const data = {...placementPayload(values), language:lang, date:selected.date, slot:selected.slot};
    try {
      const response = await apiRequest("/placement-rsvp", {method:"POST", body:JSON.stringify(data)});
      if (response?.success !== true) throw new Error("Reservation not confirmed");
      setReceipt({session:selected, child:data.childName, math:data.math, duplicate:response.duplicate, sent:response.emailSent});
      setValues({});
      focus("h1");
    } catch (err) {
      setProblem(err.code || err.status || "connection");
      if (err.status === 410) setEditing(true);
      focus(err.code === "placement_test_email" ? 'input[name="email"]' : ".hc-placement-problem");
    } finally {
      busy.current = false;
      setSending(false);
    }
  }

  return <div className="hc-site hc-placement-page">
    <NavBar/>
    <main ref={main} className="hc-wrap">
      {receipt ? <Receipt receipt={receipt} onRestart={restart}/> : !sessions.length ?
        <div className="hc-panel hc-placement-panel hc-placement-result">
          <h1 tabIndex={-1}>{c("Spring placement registration is closed.", "春季分班日预约已结束。")}</h1>
          <p>{c("Need help choosing a class? Email ", "如需选班建议，请联系 ")}{contact}</p>
          <Link className="hc-button hc-outline" to="/">{c("Back to homepage", "返回首页")}</Link>
        </div> :
        <form className="hc-panel hc-placement-panel" noValidate onSubmit={submit} aria-busy={sending}>
          <div className="hc-placement-intro">
            <p className="hc-kicker">SPRING PLACEMENT DAYS · RSVP</p>
            <h1 tabIndex={-1}>{c("Reserve your placement session", "预约春季分班日")}</h1>
            <p lang="zh-CN" className="hc-placement-zh">{c("春季分班日 · 预约确认", "请确认预约场次和孩子的信息")}</p>
            {preview && <p className="hc-notice">{c("Preview only. Use sample details. No data will be sent.", "仅供预览，请使用测试信息。不会提交任何数据。")}</p>}
          </div>
          <fieldset className="hc-placement-body" disabled={sending}>
            {selected && !editing ? <div className="hc-selected-session">
              <CalendarIcon/>
              <div><strong>{sessionLabel(selected, lang)}</strong><br/>The Yard · Eastern Market</div>
              <button type="button" onClick={() => {setEditing(true);focus('input[name="placementSlot"]:checked');}}>{c("Change", "更改")}</button>
            </div> :
              <div className="hc-placement-pick">
                <SessionPicker sessions={sessions} selected={selected} invalid={attempted && !selected}
                  onSelect={s => {setProblem(null);setParams({date:s.date, slot:s.slot},{replace:true});}}/>
                <div className="hc-pick-actions">
                  <span>The Yard · Eastern Market</span>
                  {selected && <button type="button" onClick={() => {setEditing(false);focus(".hc-selected-session button");}}>{c("Done", "确定")}</button>}
                </div>
              </div>}
            <PlacementFields values={values} errors={errors} onChange={(key,value) => {
              setValues(previous => ({...previous,[key]:value}));
              if (problem !== "placement_test_email" || key === "email") setProblem(null);
            }}/>
            {problem && problem !== "placement_test_email" && <p className="hc-placement-problem" tabIndex={-1} role="alert">
              {problem === "preview" ? c("Preview complete. No reservation was made.", "预览完成，未创建预约。")
                : problem === 410 ? c("This session is closed. Please choose another time or contact ", "该场次已停止预约。请更换时段或联系 ")
                : problem === 400 ? c("Please check your details and try again. For help, contact ", "请核对信息后重试。如需帮助，请联系 ")
                : problem === "placement_unavailable" ? c("Reservations are temporarily unavailable. Nothing was submitted. Please contact ", "预约服务暂时不可用，本次未提交。请联系 ")
                : problem === "placement_storage" ? c("We couldn’t verify your reservation. Please keep your session and contact ", "系统暂时无法核实预约。请保留所选场次并联系 ")
                : problem === "connection" ? c("We didn’t receive a response. Check your connection and retry with the same child and session, or contact ", "未收到服务器回复。请检查网络，保留相同的孩子姓名和场次重试，或联系 ")
                : c("We couldn’t confirm your reservation. Retry shortly with the same child and session, or contact ", "暂时无法确认预约。请保留相同的孩子姓名和场次，稍后重试，或联系 ")}{problem !== "preview" && contact}
            </p>}
            <button type="submit" className="hc-button hc-placement-cta" disabled={sending}>
              {sending ? c("Confirming…", "正在提交…") : c("Confirm RSVP →", "确认预约 →")}
            </button>
          </fieldset>
        </form>}
    </main>
  </div>;
}
