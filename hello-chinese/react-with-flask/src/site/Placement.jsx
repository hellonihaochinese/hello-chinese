import { useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext";
import { placementDays, sessionLabel } from "./placementSchedule";
import { usePlacementCopy, useSessions } from "./placementHooks";
import "./placement.css";

export function CalendarIcon({ pin = false }) {
  return <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {pin ? <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/></>
      : <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5 2.5 2.5 5-5"/></>}
  </svg>;
}

export function SessionPicker({ sessions, selected, onSelect, invalid = false }) {
  const c = usePlacementCopy();
  return <fieldset className="hc-placement-times">
    <legend>{c("Choose a session", "请选择场次")}</legend>
    {placementDays.map(({ date, day }) => {
      const options = sessions.filter(s => s.date === date);
      if (!options.length) return null;
      const dateText = c("Sunday, January " + day, "1 月 " + day + " 日（周日）");
      return <div key={date} className="hc-placement-day">
        <time dateTime={date}>{dateText}</time>
        <div className="hc-slot-row">{options.map(s =>
          <label key={s.slot} className="hc-slot">
            <input type="radio" name="placementSlot" value={s.date + "T" + s.slot}
              aria-label={dateText + " · " + s.time} required checked={selected === s}
              aria-invalid={invalid || undefined} aria-describedby={invalid ? "slot-error" : undefined}
              onChange={() => onSelect(s)}/>
            <span>{s.time}</span>
          </label>
        )}</div>
      </div>;
    })}
    {invalid && <p id="slot-error" className="hc-placement-error-text" role="alert">{c("Choose an available session.", "请选择可预约的场次。")}</p>}
  </fieldset>;
}

export function PlacementCard() {
  const { lang } = useLanguage();
  const c = usePlacementCopy();
  const sessions = useSessions();
  const [choice, setChoice] = useState(null);
  if (!sessions.length) return null;
  const selected = sessions.includes(choice) ? choice : sessions[0];
  const query = new URLSearchParams({date: selected.date, slot: selected.slot});
  return <section className="hc-wrap hc-placement-feature" id="spring-placement" aria-labelledby="placement-heading">
    <div className="hc-panel hc-placement-panel">
      <div className="hc-placement-intro">
        <p className="hc-kicker">{c("BEFORE SPRING CLASSES BEGIN", "春季开课前")}</p>
        <h2 id="placement-heading">{c("Spring Placement Days", "春季分班日")}</h2>
        <p className="hc-placement-zh" lang="zh-CN">{c("春季分班日 · 找到最适合孩子的班级", "找到最适合孩子的班级")}</p>
        <p className="hc-placement-description">{c("Join us at The Yard for a short, friendly placement session. We'll match your child to the right Chinese and math levels before classes begin on January 24.",
          "欢迎带孩子来 The Yard，在轻松的交流中了解孩子的中文水平，也可以选择数学评估。我们会在 1 月 24 日开课前，为孩子推荐适合的班级。")}</p>
      </div>
      <SessionPicker sessions={sessions} selected={selected} onSelect={setChoice}/>
      <p className="hc-placement-venue"><CalendarIcon pin/>The Yard · Eastern Market, Washington, DC</p>
      <Link className="hc-button hc-placement-cta" aria-live="polite" to={"/placement?" + query}>
        {c("RSVP for ", "预约 ")}{sessionLabel(selected, lang, false)} →
      </Link>
    </div>
  </section>;
}

export function PlacementLink({ faq = false, yard = false }) {
  const c = usePlacementCopy();
  const sessions = useSessions();
  if (!sessions.length) return null;
  if (yard) return <Link to="/placement" className="hc-placement-link hc-yard-placement">
    <span><CalendarIcon/>{c("Start with a Spring Placement Day", "预约春季分班日")} →</span>
    <small>{c("Strongly recommended for new and returning families.", "我们强烈建议新老学员家庭都来参加。")}</small>
  </Link>;
  return <Link to="/placement" className={"hc-placement-link" + (faq ? " hc-placement-faq" : "")}>
    {!faq && <CalendarIcon/>}
    <span>{faq ? c("Reserve a Spring Placement Day", "预约春季分班日")
      : c("New to Hello Chinese? Start with a Spring Placement Day", "第一次来你好中文？先预约春季分班日")} →</span>
  </Link>;
}
