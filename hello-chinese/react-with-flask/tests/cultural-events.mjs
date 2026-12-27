import assert from "node:assert/strict";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { createServer } from "vite";

const events = [
  {
    slug: "first-cultural-celebration", image: "hc-event-2023.webp", dateTime: "2023-08", count: 8,
    en: ["August 2023", "Washington, DC", "Our First Chinese Cultural Celebration", "13 student families", "Community Impact"],
    zh: ["2023 年 8 月", "华盛顿特区", "我们的首场中华文化庆典", "13 组学生家庭", "社区影响"],
  },
  {
    slug: "year-of-the-dragon", image: "hc-event-2024.webp", dateTime: "2024-02-11", count: 7,
    en: ["February 11, 2024", "Martin Luther King Jr. Memorial Library, Washington, DC", "Lunar New Year Celebration — Year of the Dragon", "30 student families", "Community Impact"],
    zh: ["2024 年 2 月 11 日", "华盛顿特区 · 马丁·路德·金纪念图书馆", "龙年新春庆典", "30 组学生家庭", "社区影响"],
  },
  {
    slug: "lunar-new-year-grand-opening", image: "hc-event-2026.webp", dateTime: "2026-02", count: 6,
    en: ["February 2026", "The Yard, Washington, DC", "Lunar New Year Family Day — Year of the Horse", "Lunar New Year gift packages for every family", "A New Chapter for Hello Chinese"],
    zh: ["2026 年 2 月", "华盛顿特区 · The Yard", "马年新春家庭日", "为每个家庭准备的新春礼包", "你好中文的新篇章"],
  },
  {
    slug: "terracotta-warriors", image: "hc-event-embassy.webp", dateTime: "2026-05-02", count: 4,
    en: ["May 2, 2026", "Embassy of the People's Republic of China, Washington, DC", "Exploring the Terracotta Warriors", "Smithsonian Institution", "Terracotta Warriors Conservation Workshop"],
    zh: ["2026 年 5 月 2 日", "华盛顿特区 · 中华人民共和国驻美利坚合众国大使馆", "探秘秦始皇兵马俑", "史密森学会", "兵马俑保护与修复工作坊"],
  },
];

const text = html => html.replace(/<[^>]+>/g, "").replaceAll("&#x27;", "'").replaceAll("&amp;", "&").trim();
const server = await createServer({server: {middlewareMode: true}, appType: "custom"});
try {
  const { LanguageProvider } = await server.ssrLoadModule("/src/i18n/LanguageContext.jsx");
  const { SiteHome } = await server.ssrLoadModule("/src/site/Site.jsx");
  const { CulturalEventPage } = await server.ssrLoadModule("/src/site/CulturalEventPage.jsx");
  const render = path => renderToStaticMarkup(h(LanguageProvider, null,
    h(MemoryRouter, {initialEntries: [path]}, h(Routes, null,
      h(Route, {path: "/", element: h(SiteHome)}),
      h(Route, {path: "/events/:slug", element: h(CulturalEventPage)})))));

  for (const lang of ["en", "zh"]) {
    globalThis.localStorage = {getItem: () => lang, setItem() {}};
    const home = render("/");
    const timeline = home.match(/<section[^>]*id="cultural-events"[^>]*>.*?<ol[^>]*class="hc-event-timeline"[^>]*>(.*?)<\/ol>/s)?.[1];
    assert.ok(timeline, lang + " event timeline");
    const rows = [...timeline.matchAll(/<li\b[^>]*>(.*?)<\/li>/gs)];
    assert.equal(rows.length, events.length);
    for (const [i, event] of events.entries()) {
      const [date, venue, expectedTitle, description, heading] = event[lang];
      const path = "/events/" + event.slug;
      const links = [...rows[i][1].matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gs)];
      assert.equal(links.length, 1, path);
      const [, href, card] = links[0];
      assert.equal(href, path);
      const title = text(card.match(/<h3\b[^>]*>(.*?)<\/h3>/s)?.[1] ?? "");
      assert.equal(title, expectedTitle, path);
      assert.ok(!text(home).includes(description), "Homepage should omit " + description);
      const page = render(href);
      assert.equal(text(page.match(/<h1\b[^>]*>(.*?)<\/h1>/s)?.[1] ?? ""), title, path);
      assert.ok(text(page).includes(description), description);
      assert.ok(page.includes('<time dateTime="' + event.dateTime + '"'), date);
      assert.doesNotMatch(text(page), /April 2026|2026 年 4 月|Grand Opening|Over 30 families|more than 12 families/);
      const headings = [...page.matchAll(/<h2\b[^>]*>(.*?)<\/h2>/gs)].map(match => text(match[1]));
      assert.deepEqual(headings, [lang === "zh" ? "活动亮点" : "Event Highlights", heading]);
      const counts = [...page.matchAll(/<ul\b[^>]*>(.*?)<\/ul>/gs)].map(match => match[1].match(/<li\b/g)?.length);
      assert.deepEqual(counts, event.slug === "terracotta-warriors" ? [4, 3] : [event.count]);
      const adjacent = [events[i - 1], events[i + 1]].filter(Boolean);
      assert.deepEqual([...page.matchAll(/href="\/events\/([^"]+)"/g)].map(m => m[1]), adjacent.map(other => other.slug));
      for (const other of adjacent) assert.ok(text(page).includes(other[lang][0]));
      assert.match(page, /href="\/#cultural-events"/);
      for (const html of [card, page]) {
        assert.ok(text(html).includes(date), date);
        assert.ok(text(html).includes(venue), venue);
        assert.ok(html.match(/<img\b[^>]*>/g)?.some(img => img.includes("/assets/" + event.image)), event.image);
      }
    }
    console.log("PASS " + lang + " cultural timeline and four event pages");
  }
} finally {
  await server.close();
}
