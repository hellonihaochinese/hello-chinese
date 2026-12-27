import { useEffect, useRef } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext";
import { pastEvents } from "./eventArchive";
import { EventTitle } from "./HomeOffer";
import "./culturalEventPage.css";

// These bilingual recaps are loaded only when a visitor opens a past event.
const recaps = {
  "first-cultural-celebration": {
    en: {
      intro: "Calligraphy, acrobatics, tea and Chinese food brought more than 12 families together.",
      story: "We gathered under a wooden pavilion in Washington, DC. In our group photo, you can spot the long sleeves and colorful skirts of Hanfu alongside summer T-shirts. Look for the four characters on our red banner, 你好中文.",
      alt: "The group gathers behind a red Hello Chinese banner under a wooden pavilion.",
    },
    zh: {
      intro: "12 余组家庭共同体验书法、杂技、茶艺与中国美食。",
      story: "那年夏天，我们在华盛顿特区的木亭下合影。有人穿着短袖，有人穿着宽袖长裙的汉服。找一找，大家手里的红色横幅上，写着哪四个汉字？",
      alt: "大家在木亭下拉起红色的“你好中文”横幅合影。",
    },
  },
  "year-of-the-dragon": {
    en: {
      intro: "Over 30 families and 100 attendees explored Hanfu, traditional clay art, zodiac stories and calligraphy.",
      story: "At the library, children watched as performers in Hanfu raised their hands in greeting. Their wide sleeves moved with every gesture. Can you spot the open fan in the group photo?",
      alt: "Children watch a traditional greeting, followed by a group portrait of the performers in Hanfu.",
    },
    zh: {
      intro: "30 余组家庭、100 余位来宾体验汉服、传统泥塑、生肖故事与书法。",
      story: "图书馆里，孩子们坐在一排身穿汉服的表演者面前。表演者抬手行礼时，宽大的衣袖也随之扬起。你能在下方的合影里找到那把展开的折扇吗？",
      alt: "上图是孩子们观看汉服行礼展示，下图是身着汉服的表演者合影。",
    },
  },
  "lunar-new-year-grand-opening": {
    en: {
      intro: "We celebrated the Lunar New Year in our new home with our Hello Chinese community.",
      story: "At The Yard, children gathered on a colorful rug in front of a table dressed in red. We were welcoming the new year and opening the doors to our new teaching space in Washington, DC, on the same day.",
      alt: "Children sit on a colorful rug at The Yard in front of red decorations and gold balloons.",
    },
    zh: {
      intro: "我们与你好中文大家庭在自己的新家共同庆祝春节。",
      story: "红色的桌布、金色的气球，孩子们围坐在彩色地毯上。这一天，我们和家长、孩子们一起迎接农历新年，也一起庆祝华盛顿特区 The Yard 教学点正式启用。",
      alt: "孩子们围坐在 The Yard 的彩色地毯上，前方是红色装饰和金色气球。",
    },
  },
  "terracotta-warriors": {
    en: {
      intro: "Our teaching team supported a special cultural event celebrating Chinese history and heritage.",
      story: "The event at the Chinese Embassy in Washington, DC, centered on the Terracotta Warriors. The Chinese name 兵马俑 (bīngmǎyǒng) includes a detail you might miss in English. Between 兵 (soldier) and 俑 (figure) is 马 (horse). The clay army includes horses, too.",
      alt: "The Hello Chinese team outside the Chinese Embassy in Washington, DC.",
    },
    zh: {
      intro: "你好中文教师团队助力中国历史与文化遗产特色活动。",
      story: "这场在中国驻美国大使馆举办的活动，以兵马俑为主题。看看“兵马俑”三个字，夹在“兵”和“俑”中间的是哪个字？是“马”！这支陶土做成的队伍里，除了士兵，还有战马。",
      alt: "你好中文教师团队在中国驻美国大使馆门前合影。",
    },
  },
};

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
    <div className="hc-recap-grid">
      <header>
        <p className="hc-event-date">{zh ? event.dateZh : event.date}</p>
        <h1 ref={heading} tabIndex={-1}>{zh ? event.zh : <EventTitle title={event.title}/>}</h1>
        <p className="hc-recap-place">{event.location}</p>
      </header>
      <img key={event.slug} src={"/assets/" + event.image} alt={copy.alt}/>
      <div className="hc-recap-story">
        <p>{copy.intro}</p>
        <p>{copy.story}</p>
      </div>
    </div>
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
