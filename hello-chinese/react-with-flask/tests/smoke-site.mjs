import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {mock} from "node:test";
import React from "react";
import {createServer} from "vite";
import {renderToStaticMarkup} from "react-dom/server";
import {MemoryRouter, Routes, Route} from "react-router-dom";
const h = React.createElement;
// Test in the school's local time zone, where parsing a date-only ISO string
// as midnight UTC and formatting it locally would display the previous day.
process.env.TZ = "America/New_York";
const server = await createServer({server:{middlewareMode:true}, appType:"custom"});
try {
  // Exercise in-season pages regardless of when this test runs.
  mock.timers.enable({apis:["Date"], now:Date.parse("2027-01-01T12:00:00-05:00")});
  globalThis.localStorage = {getItem(){return "en";},setItem(){}};
  const m = await server.ssrLoadModule("/src/site/Site.jsx");
  const {default: TestingInquiry} = await server.ssrLoadModule("/src/site/TestingInquiry.jsx");
  const {default: TestingPage} = await server.ssrLoadModule("/src/site/TestingPage.jsx");
  const {default: StudyTourInterest} = await server.ssrLoadModule("/src/site/StudyTourInterest.jsx");
  const {LanguageProvider, useLanguage} = await server.ssrLoadModule("/src/i18n/LanguageContext.jsx");
  function checkBrand(html) {
    for (const name of ["navbar__brand-name", "footer__brand-name"]) {
      assert.ok(html.includes(`class="${name}" lang="en">Hello Chinese — <span lang="zh-CN">你好中文</span>`), name);
    }
    assert.ok(html.includes('<p class="footer__tagline"><span lang="en">Meet the World Through Chinese.</span><span lang="zh-CN">从你好开始，与世界相见！</span></p>'));
  }
  function checkTrialLinks(html, campusId, count) {
    const href = campusId ? "/free-trial?program=" + campusId : "/free-trial";
    const trials = [...html.matchAll(/href="(\/free-trial[^"]*)"/g)].map(match => match[1]);
    assert.deepEqual(trials, Array(count).fill(href), "Trial links for " + (campusId || "general pages"));
  }
  function questions(html) {
    return Array.from(html.matchAll(/<summary>([^<]+)<span/g), match => match[1]);
  }
  function checkProgramChoices(markup) {
    assert.doesNotMatch(markup, /hc-personal|id="personalized-programs"/);
    const options = markup.match(/<div class="hc-wrap hc-program-options">([\s\S]*?)<\/div>/)?.[1];
    assert.ok(options, "Program choices");
    assert.equal(options.match(/<article /g)?.length, 3);
    assert.deepEqual([...options.matchAll(/<a [^>]*href="([^"]+)"/g)].map(m => m[1]), [
      "/programs/weekend#weekend-programs",
      "/programs/personalized/online-classes",
      "/programs/personalized/in-person-classes",
    ]);
  }
  const {upcomingSessions} = await server.ssrLoadModule("/src/site/placementSchedule.js");
  function checkPlanLinks(markup, zh = false) {
    const rows = markup.split('class="hc-schedule-row"').slice(1);
    assert.equal(rows.length, 5);
    for (const [i, name] of ["Step-In", "Step-Up", "Step-Beyond", null, "Math"].entries()) {
      const row = rows[i].split("</div>")[0];
      assert.equal(row.match(/<a /g)?.length ?? 0, name ? 1 : 0);
      if (!name) {
        const support = zh ? "中文学习辅导课" : "Chinese Learning Support Session";
        assert.ok(row.includes(`<strong>${support}</strong>`));
        continue;
      }
      const course = name === "Math" ? (zh ? "数学拓展" : "Math Enrichment")
        : name + (zh ? " 中文课程" : " Chinese Program");
      assert.ok(row.includes(`<strong>${course}</strong>`));
      assert.ok(row.includes(`href="/Enroll/${name}"`));
      assert.ok(row.includes(zh ? `选择课程方案 · ${course}` : `Select Plan for ${course}`));
    }
  }
  function checkYard(main, label) {
    const heading = main.indexOf("<h1>The Yard · DC Eastern Market</h1>");
    const enroll = main.indexOf('href="/Enroll/Sunday"');
    const building = main.indexOf('src="/assets/hc-campus-yard.webp"');
    const schedule = main.indexOf('class="hc-schedule"');
    const trial = main.indexOf('href="/free-trial?program=dc-the-yard"');
    const neighborhood = main.indexOf('src="/assets/hc-yard-neighborhood.webp"');
    assert.ok(heading >= 0 && heading < enroll && enroll < building && building < schedule);
    const invite = main.indexOf('class="hc-invite"');
    assert.ok(schedule < neighborhood && neighborhood < invite && invite < trial);
    assert.equal(main.match(/href="\/free-trial/g)?.length, 1);
    const courses = main.slice(schedule, neighborhood);
    checkPlanLinks(courses, label === "周日课程报名");
    assert.equal(courses.match(/<strong>(Math Enrichment|数学拓展)<\/strong>/g)?.length, 1);
    assert.doesNotMatch(courses, /<h3>|Grade-level Math Enrichment aligned|K–1 · Grades/);
    const math = courses.split('class="hc-schedule-row"').at(-1);
    assert.match(math, /<strong>(Math Enrichment|数学拓展)<\/strong>/);
    assert.ok(math.includes("<time>11:00 AM–12:00 PM</time>"));
    assert.ok(math.includes("Common Core"));
    assert.ok(math.includes(label === "周日课程报名"
      ? "数学课可与中文课一起报名，也可单独报名。"
      : "Students may enroll alongside Chinese classes or independently."));
    const placement = main.slice(building, schedule);
    if (upcomingSessions().length) {
      assert.ok(placement.includes('href="/placement"') && placement.includes("hc-yard-placement"));
      assert.match(placement, /Strongly recommended for new and returning families|强烈建议新老学员家庭/);
      assert.doesNotMatch(placement, /New to Hello Chinese|第一次来你好中文/);
    } else {
      assert.ok(!placement.includes('href="/placement"'));
    }
    for (const token of ['href="/Enroll/Sunday"', 'src="/assets/hc-campus-yard.webp"', 'src="/assets/hc-yard-neighborhood.webp"']) {
      assert.equal(main.split(token).length - 1, 1, "Single occurrence of " + token);
    }
    assert.ok(main.slice(enroll, building).includes(label));
  }
  function checkLocationIntro(html) {
    const intro = html.match(/<div class="hc-weekend-copy">([\s\S]*?)<\/div>/)?.[1];
    assert.ok(intro && !intro.includes("<h3"));
    const paragraphs = [...intro.matchAll(/<p>(.*?)<\/p>/gs)];
    assert.equal(paragraphs.length, 3);
    for (const name of ["Eastern Market", "Georgetown", "Silver Spring", "Rockville"]) {
      assert.ok(paragraphs[1][1].includes("<strong>" + name + "</strong>"), name);
    }
    assert.ok(!html.includes("$15–20"));
  }
  const {celebrationOpen, familyRegistration} = await server.ssrLoadModule("/src/site/celebration.js");
  assert.ok(celebrationOpen(new Date("2027-02-08T04:59:59Z")));
  assert.ok(!celebrationOpen(new Date("2027-02-08T05:00:00Z")));
  const registration = new FormData();
  for (const [name, value] of Object.entries({
    parentName:"Test Parent", email:"demo@example.org", phone:"2025550101",
    adults:"2", childCount:"2", enrolled:"no",
    "name-0":"Test A","age-0":"2.5","grade-0":"Pre-K",
    "name-1":"Test B","age-1":"8","grade-1":"3",
  })) registration.set(name, value);
  assert.deepEqual(familyRegistration(registration,"en"), {
    eventDate:"2027-02-07",language:"en",parent:{name:"Test Parent",email:"demo@example.org",phone:"2025550101"},
    adults:2, enrolled:false, children:[{name:"Test A",age:2.5,grade:"Pre-K"},{name:"Test B",age:8,grade:"3"}],
  });
  registration.set("enrolled","yes");
  assert.equal(familyRegistration(registration,"zh").enrolled,true);
  const routes = [
    ["/study-tour-interest",StudyTourInterest,"Join the interest list"],
    ["/events/lunar-new-year",m.SiteCelebration,"Lunar New Year Celebration"],
    ["/",m.SiteHome,"Meet the World"],
    ["/programs",m.SitePrograms,"Online Classes"],
    ["/programs/weekend",m.SiteWeekend,"Learning Support Session"],
    ["/programs/weekend/dc-the-yard",m.SiteCampus,"Sunday Programs"],
    ["/programs/weekend/georgetown",m.SiteCampus,"Georgetown"],
    ["/programs/weekend/silver-spring",m.SiteCampus,"Silver Spring"],
    ["/programs/weekend/rockville",m.SiteCampus,"Rockville"],
    ["/programs/personalized/online-classes",m.SitePersonalized,"Online Classes"],
    ["/programs/personalized/in-person-classes",m.SitePersonalized,"In-Person Private Classes"],
    ["/programs/personalized#online-classes",m.SitePersonalized,"Online Classes"],
    ["/programs/personalized#in-person-classes",m.SitePersonalized,"In-Person Private Classes"],
    ["/programs/personalized",m.SitePersonalized,"In-Person Private Classes"],
    ["/yct-hsk/inquiry",TestingInquiry,"YCT &amp; HSK Testing Inquiry"],
    ["/yct-hsk",TestingPage,"YCT &amp; HSK at Hello Chinese"],
    ["/why-hello-chinese",m.SiteWhy,"What Makes Us Different"],
    ["/faq",m.SiteFAQ,"Frequently Asked Questions"],
    ["/about-us",m.SiteAbout,"What Do We Believe?"],
    ["/free-trial?program=rockville",m.SiteTrial,"Submit Trial Request"],
    ["/free-trial?program=dc-the-yard",m.SiteTrial,"Select Your Trial Date"],
  ];
  for (const [path, component, expected] of routes) {
    const routePath = path.startsWith("/programs/weekend/") ? "/programs/weekend/:campusId" : path.split(/[?#]/)[0];
    const markup = renderToStaticMarkup(h(LanguageProvider,null,h(MemoryRouter,{initialEntries:[path]},h(Routes,null,h(Route,{element:h(m.SiteLayout)},h(Route,{path:routePath,element:h(component)}))))));
    assert.ok(markup.includes(expected), path);
    assert.ok(markup.includes('class="hc-season">SPRING 2027 ENROLLMENT · JOIN US NOW!</div>'), path);
    assert.ok(markup.includes("hello.nihao.chinese@gmail.com"), path);
    checkBrand(markup);
    const nav = markup.match(/<nav class="hc-nav"[^>]*>[\s\S]*?<\/nav>/)?.[0];
    assert.ok(nav, "main nav");
    for(const name of ["Our Programs","Why Hello Chinese","Parents FAQ","About Us","Book a Free Trial"]) assert.ok(nav.includes(name), name);
    assert.ok(nav.includes('href="/about-us"'), "About Us link");
    const footerMap = markup.match(/<a class="footer__map"[^>]*>[\s\S]*?<\/a>/)?.[0];
    assert.ok(footerMap?.includes("<img") && footerMap.includes("The Yard · Flagship Campus"));
    assert.ok(footerMap.includes("700 Pennsylvania Ave. SE") && footerMap.includes("Washington, DC 20003"));
    const directions = new URL(footerMap.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&"));
    assert.equal(directions.origin + directions.pathname, "https://www.google.com/maps/dir/");
    assert.equal(directions.searchParams.get("destination"), "700 Pennsylvania Ave. SE, Washington, DC 20003");
    const footerLinks = markup.split('<div class="footer__col">').slice(1).map(column =>
      [...column.split('<div class="footer__col footer__col--contact">')[0].matchAll(/href="([^"]+)"/g)].map(m => m[1]));
    assert.deepEqual(footerLinks, [
      ["/about-us", "/why-hello-chinese", "/faq", "/#cultural-events", "/#china-study-tour", "/yct-hsk", "/Terms"],
      ["/programs/weekend", "/programs/personalized/online-classes", "/programs/personalized/in-person-classes"],
    ]);
    assert.match(markup, /href="\/programs\/weekend"[^>]*>Weekend Learning Programs<\/a>/);
    if (path === "/yct-hsk/inquiry") {
      const form = markup.match(/<form[\s\S]*?<\/form>/)[0];
      for (const name of ["contactType", "parentName", "email", "phone", "studentName", "grade", "program", "years", "exam", "placement", "notes"]) {
        assert.ok(form.includes('name="' + name + '"'), name);
      }
      assert.ok(form.includes("Submit Inquiry") && form.includes("Not sure yet"));
      assert.ok(form.includes("Is your child currently enrolled in a Chinese immersion program?"));
      assert.ok(form.includes("Exam fees") && form.includes("Fees vary by exam and level."));
      assert.doesNotMatch(form, /mailto:|name="level"|name="programDetails"|majoring in Chinese/);
    }
    if (path === "/yct-hsk") {
      const headings = [...markup.matchAll(/<h[12]>(.*?)<\/h[12]>/g)].map(m => m[1]);
      assert.deepEqual(headings, [
        "YCT &amp; HSK at Hello Chinese", "What Is YCT?", "What Is HSK?", "Why Do the YCT and HSK Exams Matter?",
        "From YCT to HSK and Beyond",
      ]);
      assert.ok(markup.includes("<strong>Center for Language Education and Cooperation (CLEC) under China’s Ministry of Education</strong>"));
      assert.match(markup, /href="\/yct-hsk"[^>]*>YCT &amp; HSK Exam Services<\/a>/);
      assert.ok(markup.includes("Inquire About Testing") && markup.includes("outside our program"));
      assert.ok(markup.includes("Basic writing skills at Level 4") && markup.includes("three proficiency stages and nine levels"));
      assert.doesNotMatch(markup, /Understanding YCT|Meaningful milestones|Recognizing Every Achievement|Each student.s learning pathway may vary/);
      assert.ok(markup.includes("ages 5–15") && markup.includes("at least five years"));
      assert.ok(markup.includes("visiting scholars") && markup.includes("majoring in Chinese"));
      assert.ok(markup.includes("earning a certificate") && markup.includes("vocabulary, character recognition"));
    }
    if (path === "/study-tour-interest") {
      const form = markup.match(/<form[\s\S]*?<\/form>/)[0];
      for (const field of ["name", "email", "phone", "adults", "children", "childName-0", "childAge-0", "childSchool-0", "childGrade-0", "notes"]) {
        assert.ok(form.includes('name="'+field+'"'), field);
      }
      const pattern = form.match(/type="email"[^>]*pattern="([^"]+)"/)[1];
      const validEmail = new RegExp("^(?:" + pattern + ")$");
      assert.match("parent+trip@example.org",validEmail);
      assert.doesNotMatch("parent@example",validEmail);
      assert.ok(!form.includes("mailto:") && !form.includes("childName-1"));
      assert.ok(form.includes("does not reserve a spot") && form.includes("No payment"));
    }
    if (path === "/events/lunar-new-year" && celebrationOpen()) {
      for (const name of ["parentName","email","phone","adults","childCount","enrolled","name-0","age-0","grade-0"]) {
        assert.ok(markup.includes('name="'+name+'"'),name);
      }
      assert.ok(markup.includes("Year of the Goat gift bag") && markup.includes("Chinese snacks and drinks"));
      assert.ok(markup.includes("Register My Family"));
    }
    if (path === "/" || path === "/faq") {
      assert.equal(markup.match(/<details>/g)?.length,path === "/" ? 3 : 8);
      assert.ok(markup.includes("6–36 months") && markup.includes("2½ and 3") && markup.includes("has taught pre-K"));
      assert.ok(markup.includes("dedicated class for beginners") && markup.includes("No prior experience"));
      assert.ok(markup.includes("brief placement assessment"));
    }
    if (path === "/faq") {
      assert.ok(markup.includes("Families do not need a Chinese-speaking background."));
      assert.ok(markup.includes("timely email support"));
      assert.ok(markup.includes("enroll directly through our website"));
      assert.ok(markup.includes("Enrollment Tracker"));
      assert.match(markup, /<ul class="hc-faq-options">\s*<li><strong>Make-up Class:<\/strong>[^<]*within the same semester\.<\/li>\s*<li><strong>Class Credit:<\/strong>[^<]*for the following semester\.<\/li>/);
    }
    if (path === "/why-hello-chinese") {
      assert.match(markup, /class="hc-crumb"[^>]*>.*Why Hello Chinese<\/span><\/nav>/);
      assert.match(markup, /<span class="hc-kicker">WHY HELLO CHINESE<\/span><h1>What Makes Us Different<\/h1><\/div><\/div><div class="hc-classroom-cards hc-wrap">/);
      assert.equal(markup.match(/<h1>/g)?.length, 1);
      assert.doesNotMatch(markup, /What your child gains here|<h[12]>Why Hello Chinese/);
      for (const image of ["hc-teachers.webp","hc-classroom-2023.webp","hc-small-class.webp"]) assert.ok(markup.includes("/assets/" + image));
      assert.equal(markup.match(/class="hc-classroom-card"/g)?.length, 4);
      assert.match(markup, /<a class="hc-resource-preview hc-learning-resources"[^>]+@HelloChinese-ow3dw\/videos[^>]*><img/);
      assert.ok(!markup.includes("hc-reasons") && !markup.includes("Our Chinese Program Structure"));
      assert.ok(!markup.includes("Pre- &amp; After-Class Tutoring Support"));
      const pathway = markup.match(/<section id="yct-hsk-pathway"[\s\S]*?<\/section>/)?.[0];
      assert.ok(pathway && markup.indexOf(pathway) > markup.lastIndexOf('class="hc-classroom-card"'));
      assert.equal(pathway.match(/<article>/g)?.length, 3);
      assert.equal(pathway.match(/class="hc-learning-arrow"/g)?.length, 2);
      assert.equal(pathway.match(/class="hc-learning-icon"/g)?.length, 3);
      assert.match(pathway, /Step-In Program.*Chinese Language Foundations.*Step-Up Program.*YCT Levels 1–4.*Step-Beyond Program.*HSK &amp; AP Chinese/s);
      for (const phrase of ["A Clear Chinese Learning Pathway at Hello Chinese", "YCT Level 4", "HSK Levels 1–9", "Program placement is based on each student"]) {
        assert.ok(pathway.includes(phrase), phrase);
      }
      assert.match(pathway, /href="\/yct-hsk"[^>]*>Learn More About YCT &amp; HSK →/);
      assert.doesNotMatch(pathway, /A Long-Term Learning Path|\bages?\s*\d|elementary school|middle school|high school/i);
      for (const name of ["YCT","HSK","Small Class Sizes","Our Own Curriculum","Rich Learning Resources"]) assert.ok(markup.includes(name),name);
      assert.ok(!markup.includes("Ages 3–6") && !markup.includes("Ages 7–10"));
      assert.ok(markup.includes("Professional Teachers") && markup.includes("Our teaching team brings together young, passionate educators with at least three years of classroom teaching experience in Chinese immersion programs. We share a genuine love for teaching and working with children."));
      assert.ok(markup.includes("HSK- and YCT-aligned curriculum") && markup.includes("take-home workbooks"));
      assert.ok(markup.includes("lesson highlights and guidance for parents") && markup.includes("dedicated YouTube channel"));
      assert.ok(markup.includes("We keep our classes small, aiming for a teacher-to-student ratio of 1:5 to give each child more individualized attention and support."));
      assert.ok(!markup.includes("No more than eight students"));
    }
    if (path === "/about-us") {
      assert.match(markup, /class="hc-about-art hc-story-art"><img [^>]*src="\/assets\/hc-founders-outdoors\.webp"/);
      assert.ok(markup.includes("/assets/hc-about-values.webp"));
    }
    if (path === "/") {
      assert.deepEqual(questions(markup), [
        "What’s the minimum age to join Hello Chinese?",
        "Can my child join if they’ve never studied Chinese?",
        "Which level is right for my child?",
      ]);
      assert.match(markup, /href="\/faq"[^>]*>View All Questions/);
      assert.ok(!markup.includes("hc-classroom-card") && !markup.includes("Professional Teachers"));
      assert.match(markup, /href="\/why-hello-chinese"[^>]*>Explore Our Strengths/);
      assert.match(markup, /class="hc-classroom-feature"><img [^>]*src="\/assets\/hc-guided-practice-1620\.webp"/);
      assert.doesNotMatch(markup, /hc-weekend-copy|hc-campus-tile|hc-flagship|Find a Location Near You/);
      const activity = markup.match(/<article class="hc-event-next hc-panel">([\s\S]*?)<\/article>/)?.[1];
      assert.equal(activity.match(/<a /g)?.length || 0,celebrationOpen()?1:0);
      if (celebrationOpen()) {
        assert.ok(activity.includes('href="/events/lunar-new-year"') && activity.includes("I’m Interested"));
        assert.ok(activity.includes("$20 per family") && activity.includes("FEBRUARY 7, 2027"));
      }
      assert.ok(!activity.includes("Enroll for Spring") && !activity.includes("mailto:"));
      const exams = markup.match(/<section id="yct-hsk"[\s\S]*?<\/section>/)[0];
      assert.ok(exams.includes("Hello Chinese offers authorized YCT and HSK examination services, helping learners measure their progress and earn internationally recognized Chinese proficiency certificates. Testing is open to all Chinese language learners."));
      assert.doesNotMatch(exams, /Meaningful milestones|sponsored by|We welcome all/);
      assert.match(exams, /class="hc-button" href="\/yct-hsk\/inquiry"[^>]*>Inquire About Testing →/);
      assert.match(markup, /id="yct-hsk"[\s\S]*?class="hc-button hc-green" href="\/yct-hsk"[^>]*>More Details About YCT &amp; HSK →/);
      assert.ok(!markup.includes('/why-hello-chinese#yct-hsk-pathway'));
      assert.ok(markup.includes('<strong>YCT</strong><span>(Youth Chinese Test)</span><span lang="zh-CN">中小学生汉语考试</span>'));
      assert.ok(markup.includes('<strong>HSK</strong><span>(Chinese Proficiency Test)</span><span lang="zh-CN">汉语水平考试</span>'));
      assert.match(markup, /class="hc-hero-photo"><img [^>]*src="\/assets\/hc-hero-classroom\.webp"/);
      assert.ok(markup.replace(/<[^>]+>/g, "").includes("从你好开始，与世界相见！"));
      assert.ok(markup.replace(/<[^>]+>/g, "").includes("从一间课堂，到一个不断成长的语言文化社区。"));
      assert.equal(markup.match(/class="hc-sc-punct" lang="zh-CN">[，。！]/g)?.length, 4);
      assert.ok(markup.replace(/<[^>]+>/g, "").includes("Lunar New Year Celebration — Year of the Dragon"));
      assert.equal(markup.split('<span class="hc-title-dashes">--</span>').length - 1, 1);
      assert.ok(markup.includes('<p class="hc-event-place">The Yard, Washington, DC</p>'));
      assert.match(markup, /Hello Journey Program · International Study Tours<\/p>\s*<h2>China Study Tour<\/h2>/);
      assert.ok(markup.includes("Our 2026 Journey in China"));
      const tour = markup.match(/<section id="china-study-tour"[\s\S]*?<\/section>/)[0];
      assert.ok(tour.includes("In the summer of 2026, our inaugural study tour brought families to Beijing, Jinan, Qufu, and Tai’an to experience China’s rich history and culture firsthand."));
      assert.match(tour, /class="hc-button" href="\/study-tour-interest"[^>]*>I’m Interested/);
      assert.ok(tour.replace(/<[^>]*>/g, "").includes("Beijing (the Capital of China) &amp; Shandong Province"));
      assert.ok(!tour.includes("mailto:"));
      assert.ok(activity.replace(/<[^>]+>/g, "").includes("Hello Chinese Lunar New Year Celebration 2027 -- Year of the Goat"));
      assert.ok(markup.includes('<p class="hc-hero-sub">At Hello Chinese, we inspire the next generation through meaningful language learning and authentic cultural experiences, empowering them to explore, understand, and connect with the world.</p>'));
      for (const name of ["Our Chinese Cultural Events","Bringing culture into students’ lives to be seen, experienced, and truly understood.","Embassy of the People&#x27;s Republic of China, Washington, DC","LANGUAGE · CULTURE · CONNECTION","February 11, 2024","February 2026","May 2, 2026","Chinese Proficiency Certificates","authorized YCT and HSK","cross-cultural exchange","everything we do begins with the child","Our Shared Beliefs","Enroll for Spring 2027","The Yard","Cultural Events","China Study Tour","Authorized YCT &amp; HSK Exam Services","Learning at Hello Chinese","13 days"]) assert.ok(markup.includes(name),name);
      const main=markup.match(/<main id="hc-main">[\s\S]*?<\/main>/)[0];
      assert.ok(!main.split('<section class="hc-faq"')[0].includes("Step-In") && !main.includes("Personalized Programs"), "homepage excludes timetable and personalized cards");
      assert.ok(main.includes("youtube-nocookie.com/embed/07ic7HG2bL4"));
      assert.ok(markup.includes('href="https://www.youtube.com/@HelloChinese-ow3dw/videos"'));
      assert.ok(markup.includes('href="tel:+13019195863"'));
      assert.ok(markup.includes('href="/#cultural-events"'));
    }
    if (path === "/programs/weekend") {
      const directory = markup.match(/<section id="weekend-programs"[\s\S]*?<\/section>/)[0];
      checkLocationIntro(directory);
      assert.equal(directory.match(/class="hc-weekend-copy"/g)?.length, 1);
      assert.ok(directory.replace(/<[^>]+>/g, "").includes("Find a Location Near You -- Weekend Chinese Learning Programs"));
      assert.ok(directory.includes("four learning locations"));
      assert.ok(directory.includes("/assets/hc-campus-silver-spring.webp"));
      assert.ok(!directory.includes("Explore Our Programs"));
      const links = [...directory.matchAll(/<a [^>]*class="hc-campus-tile[^"]*"[^>]*href="([^"]+)"/g)];
      assert.deepEqual(links.map(m => m[1]), ["dc-the-yard","georgetown","silver-spring","rockville"].map(id => "/programs/weekend/" + id));
      const cards = [...markup.matchAll(/<div class="hc-campus-tile-copy">([\s\S]*?)<\/div>/g)].map(m => m[1]);
      assert.deepEqual(cards.map(card => card.match(/<h2>(.*?)<\/h2>/)?.[1]), [
        "The Yard", "Georgetown, Washington DC", "Silver Spring, MD", "Rockville Town Center, MD",
      ]);
      assert.ok(cards[0].includes('<span class="hc-campus-badge">Flagship Campus</span>'));
      assert.deepEqual(cards.map(card => card.match(/<p>(.*?)<\/p>/)?.[1]), [
        "Eastern Market, Washington DC", "Georgetown Neighborhood Library", "Sligo Creek Area", "Rockville Memorial Library",
      ]);
      assert.ok(cards[2].includes("Location details provided upon registration."));
      assert.ok(markup.replace(/<[^>]+>/g, "").includes("因为教育，我们相遇。因为同行，我们成长。"));
      assert.equal(markup.match(/class="hc-sc-punct" lang="zh-CN">[，。]/g)?.length, 4);
    }
    if (path === "/programs") {
      const main = markup.match(/<main[^>]*>([\s\S]*?)<\/main>/)[1];
      assert.ok(main.includes("<h1>Our Learning Programs</h1>") && main.includes("<span> / Programs</span>"));
      assert.doesNotMatch(main, /Personalized Programs|Learn at your child’s pace|因材施教，循序渐进/);
      assert.match(main, /href="\/programs\/weekend#weekend-programs"[^>]*>Find Your Location →<\/a>/);
      assert.doesNotMatch(main, /hc-weekend-copy|hc-campus-tile|hc-flagship/);
      assert.match(markup, /class="hc-mobile-actions"><a [^>]*href="\/programs"[^>]*>Find a Program<\/a>/);
      assert.match(markup, /href="\/free-trial"[^>]*>Book a Free Trial<\/a>/);
      checkProgramChoices(main);
    }
    if (path.startsWith("/programs/personalized#") || path.startsWith("/programs/personalized/")) {
      const main = markup.match(/<main[^>]*>([\s\S]*?)<\/main>/)[1];
      const online = path.endsWith("online-classes");
      assert.ok(main.includes("<h1>" + expected + "</h1>"));
      assert.doesNotMatch(main, /Personalized Programs/);
      assert.doesNotMatch(main, /hc-enroll-link|Request a Free Trial|View Tuition &amp; Enrollment Options|free-trial\?program/);
      assert.deepEqual([...main.matchAll(/href="\/Enroll\/Personalized\?course=([^"]+)"/g)].map(m => m[1]),
        online ? ["online-group","online-private"] : ["in-person-chinese","in-person-math"]);
      assert.ok(main.includes('href="/free-trial"'));
    }
    if (path.startsWith("/programs/weekend/") && !path.endsWith("/dc-the-yard")) {
      assert.doesNotMatch(markup, /href="\/Enroll\/Sunday"|hc-yard-neighborhood/);
      assert.ok(markup.includes('href="' + path + '/apply"'));
      assert.ok(markup.includes('href="/free-trial?program=' + path.split("/").pop() + '"'));
    }
    if (path === "/programs/weekend/silver-spring") {
      assert.ok(markup.includes("Sligo Creek Area") && markup.includes("Location details provided upon registration."));
    }
    if (path === "/programs/weekend" || path === "/programs/weekend/dc-the-yard") {
      const invite = markup.match(/<section class="hc-invite">([\s\S]*?)<\/section>/)?.[1];
      const trial = path.endsWith("dc-the-yard") ? "/free-trial?program=dc-the-yard" : "/free-trial";
      assert.ok(invite.includes('href="' + trial + '"') && invite.includes("New to Hello Chinese? Book a Free Trial"));
    }
    if (path === "/programs/weekend/georgetown") assert.ok(markup.includes("Georgetown Neighborhood Library, Washington, DC"));
    if (path === "/programs/weekend/rockville") assert.ok(markup.includes("Rockville Memorial Library, MD"));
    if (path === "/programs/weekend") {
      const flagship = markup.match(/<article class="hc-panel hc-flagship">([\s\S]*?)<\/article>/)?.[1];
      assert.ok(flagship?.includes("Flagship Campus") && flagship.includes("The Yard"));
      assert.ok(flagship.includes("View Programs at The Yard"));
      assert.ok(flagship.includes('href="/programs/weekend/dc-the-yard"'));
      assert.equal(flagship.match(/<a /g)?.length, 5);
      checkPlanLinks(flagship);
    }
    if (path === "/programs/weekend/dc-the-yard") {
      for (const name of ["Step-In Chinese Program","Step-Up Chinese Program","Step-Beyond Chinese Program","Chinese Learning Support Session","Math Enrichment"]) assert.ok(markup.includes(name), name);
      checkYard(markup.match(/<main[^>]*>([\s\S]*?)<\/main>/)[1], "Sunday Program Enrollment");
      assert.ok(markup.includes('href="/free-trial?program=dc-the-yard"'), "unified dated trial link");
    }
    if (path === "/programs/personalized") assert.ok(markup.includes('href="/Enroll/Personalized"'), "latest personalized prices reachable");
    if (path.startsWith("/free-trial?program=")) checkTrialLinks(markup, path.split("=")[1], 2);
    if (path.includes("program=rockville")) {
      assert.ok(markup.includes('value="rockville" selected=""'));
      assert.ok(!markup.includes('name="date"'));
      assert.ok(markup.includes('value="dc-the-yard"'));
    }
    if (path.includes("program=dc-the-yard")) {
      assert.ok(markup.includes('name="date"') && markup.includes('name="experience"'));
      for (const token of ['name="grade"', 'name="chinesePlacementConsent"', 'name="math"', '15–20 minutes', '20 minutes assessing']) assert.ok(markup.includes(token), token);
      assert.doesNotMatch(markup, /name="preference"|name="mathPlacementConsent"|Trial Class Preference|Tutoring Trial|directly bookable|checked=""/);
      for (const id of ["hc-chinese-trial","hc-math-interest","hc-trial-date"]) assert.ok(markup.includes('aria-labelledby="'+id+'"') && markup.includes('id="'+id+'"'));
      assert.ok(markup.includes('value="dc-the-yard" selected=""'));
      const dateLabels = [...markup.matchAll(/name="date"[^>]*value="(\d{4}-\d{2}-\d{2})"[^>]*\/><span>([^<]+)/g)];
      assert.ok(dateLabels.length > 0, "date options rendered");
      for (const [, iso, label] of dateLabels) {
        const expected = new Intl.DateTimeFormat("en-US", {timeZone:"UTC", month:"short", day:"numeric"}).format(new Date(iso));
        assert.equal(label, expected, iso);
      }
    }
    if (path === "/") {
      assert.ok(!markup.includes("Ages 3–6") && !markup.includes("Ages 7–10"));
      assert.ok(!markup.includes("hc-symbol hc-kai"));
    }
    console.log("PASS",path);
  }
  const {trialSubmission} = await server.ssrLoadModule("/src/site/trialData.js");
  const {discoveryFields} = await server.ssrLoadModule("/src/data/discovery.js");
  const {default: DiscoveryFields} = await server.ssrLoadModule("/src/components/DiscoveryFields.jsx");
  // The final Sunday review step isn't mounted during server rendering.
  // Guard against accidentally adding the source control or payload back there.
  for (const form of ["EnrollRegistration", "EnrollPersonalized"]) {
    const code = readFileSync(new URL(`../src/pages/${form}.jsx`, import.meta.url), "utf8");
    assert.doesNotMatch(code, /discoveryFields|referrerName|family referral|家庭推荐/i);
  }
  const referralUI = /discoverySource|referrerName|sourceOther|family referral|家庭推荐/i;
  assert.throws(() => discoveryFields({}), TypeError);
  const name = {source:"family", detail:"  范 Parent  "};
  const referral = {source:"family", referrerName:"范 Parent"};
  assert.deepEqual(discoveryFields(name), {discovery:referral});
  for (const source of ["friend","search","school","social","wechat","event","unknown"]) {
    assert.deepEqual(discoveryFields({source,detail:"Old"}), {discovery:{source}});
  }
  assert.deepEqual(discoveryFields({source:"other",detail:"  Library  "}), {discovery:{source:"other",other:"Library"}});
  for (const source of ["family","other"]) {
    for (const detail of ["", "   ", "x".repeat(101)]) assert.throws(() => discoveryFields({source,detail}), TypeError);
  }
  for (const source of ["", "none", "invalid"]) assert.throws(() => discoveryFields({source}), TypeError);
  assert.throws(() => trialSubmission({}, "online-group"), TypeError);
  const data = {discovery:name,parentName:"Sample Parent",email:"parent@example.test",phone:"2025550100",childName:"Sample Child",age:"8",experience:"none",notes:"Sample notes"};
  const yardData = {...data, grade:"Grade 2", chinesePlacementConsent:"no", math:"yes", mathPlacementConsent:"yes"};
  const submitYard = changes => trialSubmission({...yardData, ...changes},"dc-the-yard","2027-01-24");
  const dated = submitYard({});
  assert.equal(dated.endpoint,"/trial-email");
  assert.deepEqual(dated.payload.discovery, referral);
  assert.equal(dated.payload.trialDate,"2027-01-24");
  assert.equal(dated.payload.trialPreference,"Chinese Class Trial");
  assert.equal(dated.payload.child.grade, "Grade 2");
  assert.equal(dated.payload.chinesePlacementConsent, false);
  assert.equal(dated.payload.mathPlacementConsent, true);
  assert.equal(submitYard({mathPlacementConsent:"no"}).payload.mathPlacementConsent, false);
  const chineseOnly = submitYard({math:"no", chinesePlacementConsent:"yes"}).payload;
  assert.equal(chineseOnly.chinesePlacementConsent, true);
  assert.equal(chineseOnly.mathInterest, "No");
  assert.ok(!("mathPlacementConsent" in chineseOnly));
  for (const field of ["grade","chinesePlacementConsent","math","mathPlacementConsent"]) {
    for (const value of [undefined, "", "invalid"]) assert.throws(() => submitYard({[field]:value}), TypeError);
  }
  assert.equal(dated.payload.mathInterest,"Yes");
  assert.equal(dated.payload.child.experience,"none");
  const undated = ["georgetown","silver-spring","rockville","online-group","online-private","in-person-chinese","in-person-math","unsure"];
  for(const program of undated) {
    const result = trialSubmission({...yardData, ageMonths:"6"},program,"2027-01-24");
    if (program === "silver-spring") {
      assert.equal(result.payload.ageMonths, 6);
      assert.ok(!("age" in result.payload));
    } else {
      assert.equal(result.payload.age, yardData.age);
      assert.ok(!("ageMonths" in result.payload));
    }
    assert.equal(result.endpoint,"/trial-interest-email");
    assert.deepEqual(result.payload.discovery, referral);
    assert.equal(result.payload.program,program);
    for (const field of ["trialDate","experience","grade","chinesePlacementConsent","mathInterest","mathPlacementConsent"]) assert.ok(!(field in result.payload));
  }
  console.log("PASS all nine dated/undated request payloads");
  const {default: Enrollment} = await server.ssrLoadModule("/src/pages/EnrollPersonalized.jsx");
  const {default: Sunday} = await server.ssrLoadModule("/src/pages/EnrollSundayProgram.jsx");
  const {default: Sundays} = await server.ssrLoadModule("/src/pages/EnrollSelectDates.jsx");
  const {default: Registration} = await server.ssrLoadModule("/src/pages/EnrollRegistration.jsx");
  const {default: StepIn} = await server.ssrLoadModule("/src/pages/EnrollStepIn.jsx");
  const {default: MathOnly} = await server.ssrLoadModule("/src/pages/EnrollMath.jsx");
  const {grades} = await server.ssrLoadModule("/src/data/grades.js");
  const {emptyDraft, writeDraft, saveEnrollment, readDraft} = await server.ssrLoadModule("/src/data/enrollmentDraft.js");
  const {campuses} = await server.ssrLoadModule("/src/site/siteData.js");
  const {default: PlacementPage} = await server.ssrLoadModule("/src/site/PlacementPage.jsx");
  for (const lang of ["en", "zh"]) {
    globalThis.localStorage.getItem = () => lang;
    const page = (path, component) => renderToStaticMarkup(h(LanguageProvider,null,
      h(MemoryRouter,{initialEntries:[path]},h(component))));
    const field = value => renderToStaticMarkup(h(LanguageProvider,null,
      h(DiscoveryFields,{value,onChange:()=>{}})));
    const trialField = field({});
    assert.match(trialField, /<select name="discoverySource" required/);
    assert.match(trialField, /How did you hear about Hello Chinese/);
    assert.match(trialField, /A Hello Chinese family/);
    assert.match(trialField, /value="unknown"/);
    assert.doesNotMatch(trialField, /name="referrerName"|name="sourceOther"|value="none"/);
    const other = field({source:"other"});
    assert.match(other, /name="sourceOther"/);
    assert.doesNotMatch(other, /name="referrerName"/);
    const family = field({source:"family",detail:"Sample Parent"});
    assert.match(family, /<input (?=[^>]*name="referrerName")(?=[^>]*required)(?=[^>]*maxLength="100")/i);
    assert.match(family, /Referring parent’s or student’s name/);
    assert.doesNotMatch(trialField+other+family, /[\u3400-\u9fff]|credit|discount|bonus|enrollment/i);
    const storage = new Map();
    globalThis.sessionStorage = {getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value)};
    for (const level of ["step-in", "step-up", "step-beyond", "math"]) {
      for (const plan of [1, 2, 3, 4, 5, 6]) {
        const html = page(`/enroll/sundays?level=${level}&plan=${plan}&child=1`, Sundays);
        const math = level === "math" ? plan === 6 : level !== "step-beyond" && [4, 5].includes(plan);
        const select = html.match(/<select[^>]*name="mathGrade"[^>]*>.*?<\/select>/)?.[0];
        assert.equal(!!select, math, level + " plan " + plan);
        if (!math) continue;
        assert.ok(html.indexOf(select) < html.indexOf('class="picker"'));
        assert.match(select, /required/);
        for (const [en, zh] of grades) {
          assert.ok(select.includes(`value="${en}">${lang === "zh" ? zh : en}</option>`));
        }
      }
    }
    writeDraft({...emptyDraft(), parent: {name: "Test", phone: "2025550100", email: "test@example.org"}});
    saveEnrollment(0, {levelKey: "step-in", planId: 4, dates: [], student: {grade: "Grade 1"}});
    saveEnrollment(1, {levelKey: "math", planId: 6, dates: [], student: {grade: "Grade 5"}});
    for (const [i, child] of readDraft().enrollments.entries()) {
      const url = `/enroll/sundays?level=${child.levelKey}&plan=${child.planId}&child=${i + 1}`;
      for (const html of [page(url, Sundays), page("/enroll/registration?child=" + (i + 1), Registration)]) {
        assert.ok(html.includes(`value="${child.student.grade}" selected=""`));
        assert.doesNotMatch(html, referralUI);
      }
    }
    for (const [path, component] of [["sunday", Sunday], ["step-in", StepIn], ["math", MathOnly]]) {
      assert.match(page("/enroll/" + path + "?child=1", component), /href="[^"]*child=1"/);
    }
    delete globalThis.sessionStorage;
    console.log("PASS " + lang + " Sunday math grade selection, per-child registration and plan changes");
    const home = page("/", m.SiteHome);
    const testing = page("/yct-hsk", TestingPage);
    assert.ok(home.includes('href="/yct-hsk"') && page("/why-hello-chinese", m.SiteWhy).includes('href="/yct-hsk"'));
    assert.ok(testing.includes(lang === "zh" ? "咨询考试事宜" : "Inquire About Testing"));
    assert.ok(testing.includes("中小学生汉语考试") && testing.includes("汉语水平考试"));
    assert.ok(testing.includes("AP Chinese") || testing.includes("AP 中文"));
    assert.ok(testing.includes('href="https://www.chinesetest.cn"'));
    assert.match(testing, /href="\/yct-hsk\/inquiry"/);
    assert.doesNotMatch(testing, /mailto:|hc-exam-results|hc-exam-variation/);
    const hsk = testing.match(/id="hsk">([\s\S]+?)<\/section>/)[1];
    assert.doesNotMatch(hsk, /YCT/);
    assert.ok(hsk.includes(lang === "zh" ? "至少五年" : "at least five years"));
    const inquiry = page("/yct-hsk/inquiry", TestingInquiry);
    assert.ok(inquiry.includes(lang === "zh" ? "提交考试咨询" : "Submit Inquiry"));
    assert.ok(inquiry.includes(lang === "zh" ? "水平测评" : "placement assessment"));
    const studyYears = inquiry.match(/<select name="years"[^>]*required[^>]*>([\s\S]*?)<\/select>/)[1];
    assert.match(studyYears, /^<option [^>]*value=""[^>]*selected/);
    assert.deepEqual([...studyYears.matchAll(/<option [^>]*value="([^"]*)"/g)].map(m => m[1]),
      ["", "0", "lt1", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10+"]);
    for (const text of lang === "zh" ? ["未学过中文", "不满 1 年", "1 年", "2 年", "10 年及以上"]
      : ["No prior study", "Less than 1 year", "1 year", "2 years", "10 years or more"]) {
      assert.ok(studyYears.includes(">" + text + "</option>"), text);
    }
    assert.match(page("/Enroll/Sunday", Sunday), /class="enroll-back__link"[^>]*href="\/programs"/);
    // Include the shared header, footer and sticky actions on both language versions.
    const campusPage = id => renderToStaticMarkup(h(LanguageProvider,null,
      h(MemoryRouter,{initialEntries:["/programs/weekend/" + id]},h(Routes,null,
        h(Route,{element:h(m.SiteLayout)},h(Route,{path:"/programs/weekend/:campusId",element:h(m.SiteCampus)}))))));
    checkTrialLinks(campusPage("unknown"), null, 2);
    checkTrialLinks(page("/programs/weekend", m.SiteWeekend), null, 1);
    const locations = home.match(/<section class="hc-wrap hc-home-locations"[\s\S]*?<\/section>/)?.[0];
    assert.equal(locations?.match(/class="hc-home-location"/g)?.length, 4);
    assert.ok(home.indexOf(locations) < home.indexOf('id="cultural-events"'));
    assert.ok(locations.includes(lang === "en" ? "Find a Class Near You" : "查找附近的课程"));
    assert.ok(locations.includes(lang === "en" ? "Explore our Chinese learning programs across the DC area." : "了解我们在大华盛顿地区开设的中文课程。"));
    assert.match(locations, /href="\/programs"[^>]*>(More Details|更多详情) →/);
    assert.ok(locations.includes(lang === "en" ? "Flagship Campus" : "旗舰校区") && locations.includes("The Yard"));
    assert.ok(!home.includes("春季分班日 · 找到最适合孩子的班级"));
    assert.equal(home.includes('id="spring-placement"'), !!upcomingSessions().length);
    assert.equal(home.includes('class="hc-placement-zh"'), !!upcomingSessions().length && lang === "zh");
    assert.doesNotMatch(home + page("/placement", PlacementPage), /hc-placement-note|No commitment/);
    for (const campus of campuses) {
      const path = "/programs/weekend/" + campus.id;
      const card = locations.split('id="home-' + campus.id + '"')[1]?.split("</a>")[0];
      assert.ok(card?.includes('href="' + path + '"') && card.includes('src="/assets/' + campus.image + '"'));
      assert.ok(card.includes(campus.locationTitle));
      const campusHtml = campusPage(campus.id);
      checkTrialLinks(campusHtml, campus.id, campus.flagship ? 3 : 4);
      if (campus.flagship) continue;
      const panel = campusHtml.match(/<article class="hc-panel">([\s\S]+?)<\/article>/)[1];
      const zh = lang === "zh";
      const enroll = panel.match(/<a [^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/);
      assert.equal(enroll[1], path + "/apply");
      assert.equal(enroll[2], zh ? "课程报名 →" : "Enrollment for Classes →");
      const infants = campus.id === "silver-spring";
      if (campus.id === "rockville") {
        assert.doesNotMatch(panel, /hc-course-facts|\$[0-9]/);
        assert.ok(panel.includes(zh ? "课表和学费确定后" : "when dates and tuition are available"));
      } else {
        assert.doesNotMatch(panel, /课表和学费确定后|when dates and tuition are available/);
        const details = infants
          ? ["6–36", "40–45", zh ? "每月第二个周六" : "Second Saturday of each month", "$35", "$300"]
          : ["Step-In","Step-Up","Step-Beyond",zh ? "分班测评" : "placement assessment",
            zh ? "每周六" : "Every Saturday", zh ? "下午 4:30–5:30" : "4:30–5:30 PM", "$40", "$360"];
        for (const text of [...details, zh ? "10 节" : "10 classes"]) assert.ok(panel.includes(text), text);
        if (infants) assert.doesNotMatch(panel, /\d:\d\d|上午|下午/);
      }
      const form = renderToStaticMarkup(h(LanguageProvider,null,
        h(MemoryRouter,{initialEntries:[path + "/apply"]},h(Routes,null,
          h(Route,{path:"/programs/weekend/:campusId/apply",element:h(Enrollment)})))));
      assert.ok(form.includes(campus.locationTitle) && form.includes('class="personalized-submit"'));
      checkTrialLinks(form, campus.id, 1);
      const trial = page("/free-trial?program=" + campus.id, m.SiteTrial);
      assert.doesNotMatch(form, referralUI);
      assert.match(trial, /name="discoverySource" required/);
      for (const html of [form, trial]) {
        assert.equal(html.includes('name="age"'), !infants);
        assert.equal(html.includes('name="ageMonths"'), infants);
        if (infants) {
          const input = html.match(/<input [^>]*name="ageMonths"[^>]*>/)[0];
          for (const attr of ['min="6"', 'max="36"', 'step="1"', 'required']) assert.ok(input.includes(attr));
        }
      }
      assert.doesNotMatch(form, /personalized-price|name="plan"|href="\/Enroll\/Sunday"/);
    }
    console.log("PASS " + lang + " campus photos, booking copy and campus-specific forms");
    const choices = page("/programs/personalized#online-classes", m.SitePersonalized);
    const privateChoices = page("/programs/personalized/in-person-classes", m.SitePersonalized);
    for (const section of [choices, privateChoices]) {
      assert.equal(section.match(/class="hc-panel hc-online-choice"/g)?.length, 2);
      assert.equal(section.split(lang === "zh" ? ">报名 →</span>" : ">Enroll →</span>").length - 1, 2);
      assert.doesNotMatch(section, /hc-enroll-link|free-trial[?]program|查看学费与报名选项|申请免费试听/);
    }
    assert.ok(choices.includes(lang === "zh" ? "每班最多 3 名学生" : "groups of up to 3 students"));
    assert.ok(choices.includes(lang === "zh" ? "线上一对一中文课" : "One-on-One Online Classes"));
    const catalog = page("/Enroll/Personalized", Enrollment);
    for (const [slug, single, pack] of [
      ["online-group",40,350], ["online-private",60,550],
      ["in-person-chinese",80,720], ["in-person-math",80,720],
    ]) {
      const path = "/Enroll/Personalized?course=" + slug;
      assert.ok(catalog.includes('href="' + path + '"'));
      assert.ok((slug.startsWith("online-") ? choices : privateChoices).includes('href="' + path + '"'));
      const html = page(path, Enrollment).match(/<main[^>]*>([\s\S]*?)<\/main>/)[1];
      assert.deepEqual([...html.matchAll(/class="personalized-price__amount"><strong>[^0-9]*([0-9]+)/g)].map(m => Number(m[1])), [single,pack]);
      assert.ok(html.includes('href="/free-trial?program=' + slug + '"'));
      assert.ok(html.includes(lang === "zh" ? "提交报名申请" : "Submit Enrollment Application"));
      assert.doesNotMatch(html, /mailto:|Continue by Email|personalized-email/);
      assert.equal(html.includes('name="day"'), slug === "online-group");
      assert.doesNotMatch(html, referralUI);
      assert.match(page("/free-trial?program=" + slug, m.SiteTrial), /name="discoverySource" required/);
      for (const name of ["parentName","email","studentName","age","plan"]) assert.ok(html.includes('name="' + name + '"'));
    }
    console.log("PASS " + lang + " class-specific tuition, application and separate trial links");
  }
  const chinese = renderToStaticMarkup(h(LanguageProvider,null,h(MemoryRouter,{initialEntries:["/"]},h(Routes,null,h(Route,{element:h(m.SiteLayout)},h(Route,{path:"/",element:h(m.SiteHome)}))))));
  const locationsZh = renderToStaticMarkup(h(LanguageProvider,null,h(MemoryRouter,null,h(m.SiteWeekend))));
  const programsZh = renderToStaticMarkup(h(LanguageProvider,null,h(MemoryRouter,null,h(m.SitePrograms))));
  assert.doesNotMatch(chinese + programsZh, /hc-weekend-copy|hc-campus-tile|hc-flagship/);
  assert.match(programsZh, /href="\/programs\/weekend#weekend-programs"[^>]*>查找教学点 →/);
  checkProgramChoices(programsZh);
  const yardZh = renderToStaticMarkup(h(LanguageProvider,null,
    h(MemoryRouter,{initialEntries:["/programs/weekend/dc-the-yard"]},
      h(Routes,null,h(Route,{path:"/programs/weekend/:campusId",element:h(m.SiteCampus)})))));
  checkYard(yardZh, "周日课程报名");
  checkLocationIntro(locationsZh);
  checkPlanLinks(locationsZh, true);
  assert.equal(locationsZh.match(/class="hc-campus-tile-copy"/g)?.length, 4);
  checkBrand(chinese);
  assert.ok(locationsZh.includes("旗舰校区") && locationsZh.includes("马里兰州 Sligo Creek 一带") && !locationsZh.includes("Silver Spring, MD"));
  assert.ok(locationsZh.includes("报名后提供具体上课地址。") && locationsZh.includes("初次了解你好中文？预约免费试听"));
  assert.deepEqual(questions(chinese), [
    "孩子最早几岁可以加入你好中文？",
    "孩子从未学过中文，可以参加吗？",
    "我的孩子适合哪个级别？",
  ]);
  assert.ok(chinese.includes("分班测评") && !chinese.includes("hc-classroom-card"));
  assert.match(chinese, /href="\/study-tour-interest"[^>]*>我感兴趣/);
  const whyZh = renderToStaticMarkup(h(LanguageProvider,null,h(MemoryRouter,null,h(m.SiteWhy))));
  const faqZh = renderToStaticMarkup(h(LanguageProvider,null,h(MemoryRouter,null,h(m.SiteFAQ))));
  assert.ok(whyZh.includes("<h1>我们的教学特色</h1>") && !whyZh.includes("孩子在这里，获得什么"));
  assert.equal(whyZh.match(/class="hc-classroom-card"/g)?.length, 4);
  assert.ok(whyZh.includes("你好中文课程进阶路径") && whyZh.includes("HSK 一至九级"));
  assert.match(whyZh, /href="\/yct-hsk"[^>]*>了解更多 YCT 与 HSK 考试信息 →/);
  assert.ok(!whyZh.includes("我们的中文课程体系") && whyZh.includes("小班教学"));
  for (const phrase of ["课后练习册", "家长辅导建议", "力求将师生比保持在 1:5", "至少三年"]) {
    assert.ok(whyZh.includes(phrase), phrase);
  }
  assert.equal(questions(faqZh).length, 8);
  for (const phrase of ["线上学习资源", "本学期补课", "下学期抵扣", "直接在官网报名"]) {
    assert.ok(faqZh.includes(phrase), phrase);
  }
  if (celebrationOpen()) assert.ok(chinese.includes("其他家庭每户 20 美元。"));
  assert.ok(chinese.includes("2027 春季课程 · 立即加入我们！") && chinese.includes("6–36 个月"));
  assert.ok(chinese.includes("两岁半到三岁") && chinese.includes("专门的零基础班"));
  assert.ok(chinese.replace(/<[^>]+>/g, "").includes("从你好开始，与世界相见！"));
  assert.ok(locationsZh.includes("查找附近的教学点") && locationsZh.includes("周末学习项目") && chinese.includes("2026 年 5 月 2 日") && chinese.includes("文化活动") && chinese.includes("中国文旅游学") && chinese.includes("免费试听") && chinese.includes("走进我们的课堂"));
  assert.ok(chinese.includes("我们的课程") && chinese.includes("家长常见问题") && chinese.includes("关于我们") && chinese.includes("预约免费试听"));
  console.log("PASS Chinese homepage and updated bilingual navigation");
  function DateProbe() {
    const {tDate} = useLanguage();
    return h("p", null, [
      tDate("2027-01-24", {year:"numeric", month:"long", day:"numeric", weekday:"long"}),
      tDate("2027-02-01", {year:"numeric", month:"long"}),
      tDate("2027-01-24T00:30:00Z", {month:"short", day:"numeric"})
    ].join("|"));
  }
  for (const [lang, expected] of [["en", "Sunday, January 24, 2027|February 2027|Jan 23"], ["zh", "2027年1月24日星期日|2027年2月|1月23日"]]) {
    globalThis.localStorage.getItem = () => lang;
    assert.equal(renderToStaticMarkup(h(LanguageProvider,null,h(DateProbe))), "<p>"+expected+"</p>");
  }
  console.log("PASS date-only calendars in both languages, timestamp behavior preserved");
} finally {
  mock.timers.reset();
  await server.close();
}
