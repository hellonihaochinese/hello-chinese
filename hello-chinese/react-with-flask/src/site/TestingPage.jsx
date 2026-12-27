import { Link } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext";
import "./testingPage.css";

const tests = [
  {
    id: "YCT",
    name: "Youth Chinese Test",
    zh: "中小学生汉语考试",
    introduction: [
      ["YCT is an internationally recognized Chinese proficiency test designed specifically for young learners studying Chinese as a second language. It assesses their ability to understand and use Chinese in everyday life and school settings.",
        "YCT 是专为将中文作为第二语言学习的青少年设计的国际中文水平考试，考查他们在日常生活和学校里理解和运用中文的能力。"],
    ],
    audience: [
      ["Elementary and middle school students, typically ages 6–15", "小学生和初中生，通常为 6 至 15 岁"],
      ["Children and teenagers learning Chinese as a second language", "将中文作为第二语言学习的儿童和青少年"],
    ],
    skills: [
      ["Listening comprehension", "听力理解"],
      ["Reading comprehension", "阅读理解"],
      ["Vocabulary and sentence structures", "词汇和句式"],
      ["Everyday Chinese language skills", "日常中文运用能力"],
      ["Basic writing skills at Level 4", "基础书写能力（四级）"],
    ],
    levels: ["The YCT written test includes four levels (YCT Levels 1–4), allowing students to progress step by step as their Chinese language skills develop. Separate speaking assessments are also available at the elementary and intermediate levels.",
      "YCT 笔试分为一至四级，学生可以随着中文能力的提高逐级学习和报考。另设独立的初级和中级口试。"],
    note: ["YCT provides young learners with an age-appropriate way to measure their progress and build confidence in learning Chinese.",
      "YCT 以适合孩子年龄的方式，帮助他们看见自己的进步，建立学习中文的信心。"],
  },
  {
    id: "HSK",
    name: "Chinese Proficiency Test",
    zh: "汉语水平考试",
    introduction: [
      ["HSK (Hanyu Shuiping Kaoshi) is an internationally recognized Chinese proficiency test designed for learners across a broad range of ages and language proficiency levels.",
        "HSK（汉语水平考试）是一项国际认可的中文水平考试，适合不同年龄和中文水平的学习者。"],
      ["For students who have developed a strong foundation through YCT, HSK can be a natural next step in their Chinese learning journey.",
        "通过 YCT 打下扎实基础后，学生可以根据自身情况，进一步准备 HSK。"],
    ],
    audience: [
      ["Middle and high school students", "初中生和高中生"],
      ["College and university students", "高校学生"],
      ["Adult Chinese language learners", "成年中文学习者"],
    ],
    skills: [
      ["Listening comprehension", "听力理解"],
      ["Reading comprehension", "阅读理解"],
      ["Speaking and communication", "口语表达与交流"],
      ["Writing skills", "写作能力"],
      ["Translation skills at advanced levels", "翻译能力（高等）"],
    ],
    levels: ["The updated HSK framework includes three proficiency stages and nine levels, supporting learners from beginner to advanced Chinese proficiency.",
      "新版 HSK 采用“三等九级”的分级体系，涵盖从初等到高等的不同中文水平。"],
    note: ["For younger learners, YCT is often a more appropriate starting point, as its topics, vocabulary, and expectations are designed specifically for children.",
      "对于年龄较小的孩子，YCT 通常更适合作为起点，因为它的话题、词汇和能力要求都是为儿童设计的。"],
  },
];

const benefits = [
  {
    title: ["Measurable Progress", "看见进步"],
    detail: ["Understand students’ Chinese language development through internationally recognized assessments.",
      "通过国际认可的评估，了解孩子的中文能力有了哪些进步。"],
    icon: <path d="M4 5v23h24M10 23v-5m7 5V13m7 10V8M9 12l7-6 4 1 6-5"/>,
  },
  {
    title: ["Confidence & Motivation", "增强信心和动力"],
    detail: ["Build confidence by recognizing and celebrating meaningful learning achievements.",
      "和孩子一起庆祝学习中的每一次收获，让他们更有信心继续学习。"],
    icon: <><circle cx="16" cy="12" r="9"/><path d="m10 19-3 10 6-3 3 4 3-10m3-1 3 10-6-3m-7-14 3 3 5-6"/></>,
  },
  {
    title: ["Clear Learning Goals", "明确学习目标"],
    detail: ["Establish clear milestones that encourage continued growth and language development.",
      "设定清晰的阶段性目标，鼓励孩子持续提高中文能力。"],
    icon: <><path d="M27 13a12 12 0 1 1-8-8M22 15a7 7 0 1 1-5-5m-2 7L26 6m-5 5 1-6 5-3v4h4l-4 5z"/></>,
  },
  {
    title: ["Long-Term Learning", "支持长期学习"],
    detail: ["Build a strong foundation for more advanced Chinese study, future academic opportunities, and AP Chinese preparation.",
      "为更深入的中文学习、未来的学业发展和 AP 中文课程打好基础。"],
    icon: <path d="M16 9Q10 4 3 6v19q7-2 13 2 6-4 13-2V6q-7-2-13 3v18M8 12l4 1m-4 4 4 1m8-5 4-1m-4 6 4-1"/>,
  },
];

const stages = [
  [["YCT — Building the Foundation", "YCT — 打好基础"],
    ["Develop essential Chinese language skills, build confidence, and establish early learning milestones.",
      "掌握基本的中文技能，建立自信，设定学习初期的阶段目标。"]],
  [["HSK — Developing Proficiency", "HSK — 提升语言能力"],
    ["Strengthen Chinese communication skills across everyday, academic, and broader language-learning contexts.",
      "在日常生活、课堂学习和更多场景中，提高用中文交流的能力。"]],
  [["AP Chinese Language and Culture — Academic Growth", "AP 中文语言与文化 — 学术发展"],
    ["Apply Chinese language skills in more advanced academic and cultural contexts while developing a deeper understanding of Chinese language and culture.",
      "在更深入的学术和文化情境中运用中文，加深对中文和中华文化的理解。"]],
];

function TestCard({ test, copy }) {
  const list = items => <ul>{items.map(item => <li key={item[0]}>{copy(...item)}</li>)}</ul>;
  return <section className="hc-exam-card" id={test.id.toLowerCase()}>
    <div>
      <h2>{copy("What Is " + test.id + "?", "什么是 " + test.id + "？")}</h2>
      <h3 className="hc-exam-name"><span lang="en">{test.name}</span> | <span lang="zh-CN">{test.zh}</span></h3>
      {test.introduction.map(item => <p key={item[0]}>{copy(...item)}</p>)}
    </div>
    <div><h3>{copy("Who Is It For?", "适合谁参加？")}</h3>{list(test.audience)}</div>
    <div><h3>{copy("What Does It Assess?", "考查哪些能力？")}</h3>{list(test.skills)}</div>
    <div><h3>{copy("Test Levels", "考试级别")}</h3><p>{copy(...test.levels)}</p></div>
    <p className="hc-exam-note">{copy(...test.note)}</p>
  </section>;
}

export default function TestingPage() {
  const { lang } = useLanguage();
  const c = (en, zh) => lang === "zh" ? zh : en;
  const subject = c("YCT & HSK Testing Inquiry", "YCT 与 HSK 考试咨询");
  const body = c("Dear Hello Chinese Team,\n\nCould you share the upcoming test dates, available levels and registration details for YCT and HSK?\n\nThank you!",
    "你好中文的老师们好！\n\n想了解近期 YCT 和 HSK 考试的日期、可报考级别和报名方式。谢谢！");
  const inquiry = "mailto:hello.nihao.chinese@gmail.com?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);

  return <div className="hc-exams">
    <div className="hc-wrap">
      <nav aria-label={c("Breadcrumb", "当前位置")} className="hc-crumb">
        <Link to="/">{c("Home", "首页")}</Link> / <span aria-current="page">{c("YCT & HSK", "YCT 与 HSK")}</span>
      </nav>
      <section className="hc-exam-hero">
        <div>
          <h1>{c("YCT & HSK at Hello Chinese", "你好中文的 YCT 与 HSK 考试")}</h1>
          <p>{c(
            <>Hello Chinese offers authorized YCT and HSK examination services and helps students prepare for these internationally recognized Chinese proficiency tests, sponsored by the <strong>Center for Language Education and Cooperation (CLEC) under China’s Ministry of Education</strong>.</>,
            <>你好中文提供经授权的 YCT 和 HSK 考试服务，并帮助学生准备这两项由<strong>中国教育部中外语言交流合作中心（CLEC）</strong>主办、获得国际认可的中文水平考试。</>
          )}</p>
          <p>{c("Through these assessments, students can measure their Chinese language proficiency, celebrate their achievements, and set meaningful goals for continued learning.",
            "通过考试，学生可以了解自己的中文水平，庆祝学习成果，为接下来的学习设定有意义的目标。")}</p>
          <p>{c("Testing opportunities are open to both Hello Chinese students and learners outside our program.",
            "无论是否在你好中文就读，都欢迎报名参加考试。")}</p>
          <a href={inquiry} className="hc-button">{c("Inquire About Testing", "咨询考试事宜")} <span aria-hidden="true">→</span></a>
        </div>
        <img src="/assets/hc-guided-practice-810.webp"
          srcSet="/assets/hc-guided-practice-810.webp 810w, /assets/hc-guided-practice-1620.webp 1620w"
          sizes="(max-width: 860px) 100vw, 42vw" width="810" height="540"
          alt={c("A teacher and student working through a Chinese exercise together", "老师陪孩子一起做中文练习")} />
      </section>
      <div className="hc-exam-pair">
        {tests.map(test => <TestCard key={test.id} test={test} copy={c}/>)}
      </div>
    </div>
    <section className="hc-exam-benefits">
      <div className="hc-wrap">
        <h2>{c("Why Do These Tests Matter?", "为什么要参加这些考试？")}</h2>
        <p>{c("Children may spend years learning Chinese without always realizing how much progress they have made. YCT and HSK help students and families recognize that growth.",
          "学了几年中文，孩子有时并没有意识到自己进步了多少。YCT 和 HSK 能帮助孩子和家长看到这些变化。")}</p>
        <ul>{benefits.map(item => <li key={item.title[0]}>
          <svg viewBox="0 0 32 32" width="36" height="36" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" aria-hidden="true">{item.icon}</svg>
          <h3>{c(...item.title)}</h3><p>{c(...item.detail)}</p>
        </li>)}</ul>
      </div>
    </section>
    <section className="hc-wrap hc-exam-results">
      <img src="/assets/hc-hero-classroom.webp" width="1536" height="1024" loading="lazy"
        alt={c("Three students smiling together in their Chinese classroom", "三位孩子在中文课堂上开心地合影")}/>
      <div>
        <h2>{c("Recognizing Every Achievement", "肯定每一份努力")}</h2>
        <p>{c("Official YCT and HSK score reports provide a recognized record of students’ Chinese language proficiency and learning achievements.",
          "YCT 和 HSK 官方成绩报告记录了学生的中文水平和学习成果。")}</p>
        <p>{c("For young learners, these results reflect their growing ability to understand spoken Chinese, recognize Chinese characters and vocabulary, read age-appropriate texts, and use Chinese in everyday situations.",
          "对孩子来说，成绩反映了他们听懂中文、认读汉字和词语、阅读适龄文章，以及在生活中运用中文的能力。")}</p>
        <p>{c("Beyond a test result, every milestone represents the effort, dedication, and progress students have made throughout their Chinese learning journey.",
          "每一次进步的背后，都有孩子在学习中文的过程中付出的时间、心血和努力。")}</p>
      </div>
    </section>
    <section className="hc-exam-path">
      <div className="hc-wrap">
        <h2>{c("From YCT to HSK and Beyond", "从 YCT 到 HSK，再到更深入的学习")}</h2>
        <p>{c("As students grow, their language abilities and learning goals grow with them. YCT and HSK can support their long-term Chinese language development and help lay the foundation for future AP Chinese Language and Culture preparation.",
          "随着孩子长大，他们的语言能力和学习目标也在不断变化。YCT 和 HSK 可以支持长期的中文学习，为今后学习 AP 中文语言与文化课程打下基础。")}</p>
        <ol>{stages.map(([title, detail]) => <li key={title[0]}><h3>{c(...title)}</h3><p>{c(...detail)}</p></li>)}</ol>
        <p className="hc-exam-variation">{c("Each student's learning pathway may vary depending on their age, language proficiency, and individual goals.",
          "每个孩子的学习路径都会因年龄、中文水平和个人目标而有所不同。")}</p>
        <p>{c("For more information about the official YCT and HSK examinations, visit ", "如需了解更多 YCT 和 HSK 考试信息，请访问考试官网 ")}
          <a href="https://www.chinesetest.cn" target="_blank" rel="noopener noreferrer">www.chinesetest.cn</a>{c(".", "。")}</p>
      </div>
    </section>
  </div>;
}
