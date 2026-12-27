import { useEffect, useRef } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext";
import { pastEvents } from "./eventArchive";
import { recaps } from "./eventRecaps";
import { EventTitle } from "./HomeOffer";
import "./culturalEventPage.css";

function EventDetails({ event, zh }) {
  return <p className="hc-recap-meta">
    <time dateTime={event.dateTime}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="5" width="18" height="16" rx="3"/>
        <path d="M7 3v4m10-4v4M3 10h18M8 14h1m3 0h1m3 0h1M8 17h1m3 0h1"/>
      </svg>
      {zh ? event.dateZh : event.date}
    </time>
    <span>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/>
        <circle cx="12" cy="10" r="2.75"/>
      </svg>
      {zh ? event.locationZh : event.location}
    </span>
  </p>;
}

function Highlights({ items, zh }) {
  return <section className="hc-recap-highlights">
    <h2>
      <svg viewBox="0 0 50 40" aria-hidden="true">
        <path fill="currentColor" d="M1 14Q25-9 49 14L34 29Q25 21 16 29Z"/>
        <path d="M25 35 3 13m22 22L10 8m15 27L18 5m7 30V4m0 31 7-30m-7 30L40 8M25 35l22-22" stroke="#fff9ed" strokeWidth="1.4"/>
        <path d="M1 14l24 21 24-21M15 28l13 10m7-10L22 38m-3-12 6 9 6-9M25 25v10" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/>
      </svg>
      {zh ? "活动亮点" : "Event Highlights"}
    </h2>
    <ul role="list">{items.map(item => <li key={item}>{item}</li>)}</ul>
  </section>;
}

function ClosingSection({ copy }) {
  const { heading, workshop, closing } = copy;
  return <section className="hc-recap-closing">
    <h2>{heading}</h2>
    {workshop && <>
      <p>{workshop.intro}</p>
      <p>{workshop.lead}</p>
      <ul>{workshop.goals.map(goal => <li key={goal}>{goal}</li>)}</ul>
    </>}
    <p>{closing}</p>
  </section>;
}

export function CulturalEventPage() {
  const { slug } = useParams();
  const { lang } = useLanguage();
  const zh = lang === "zh";
  const index = pastEvents.findIndex(item => item.slug === slug);
  const event = pastEvents[index];
  const heading = useRef(null);

  useEffect(() => {
    heading.current?.focus({preventScroll: true});
  }, [slug]);

  if (!event) return <Navigate to="/#cultural-events" replace/>;
  const copy = recaps[slug][zh ? "zh" : "en"];
  const previous = pastEvents[index - 1];
  const next = pastEvents[index + 1];

  return <article className="hc-wrap hc-recap">
    <Link className="hc-text-link hc-recap-back" to="/#cultural-events">
      ← {zh ? "返回文化活动" : "Back to cultural events"}
    </Link>
    <header>
      <h1 ref={heading} tabIndex={-1}>{zh ? event.zh : <EventTitle title={event.title}/>}</h1>
      <EventDetails event={event} zh={zh}/>
    </header>
    <div className="hc-recap-grid">
      <img key={event.slug} src={"/assets/" + event.image} alt={copy.alt}
        width={event.width} height={event.height}/>
      <div className="hc-recap-story">
        {copy.story.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
      </div>
    </div>
    <Highlights items={copy.highlights} zh={zh}/>
    <ClosingSection copy={copy}/>
    <nav className="hc-recap-nav" aria-label={zh ? "浏览往期活动" : "More past events"}>
      {previous && <Link className="hc-text-link" to={"/events/" + previous.slug}>
        ← {zh ? previous.dateZh : previous.date}
      </Link>}
      {next && <Link className="hc-text-link hc-recap-later" to={"/events/" + next.slug}>
        {zh ? next.dateZh : next.date} →
      </Link>}
    </nav>
  </article>;
}

export default CulturalEventPage;
