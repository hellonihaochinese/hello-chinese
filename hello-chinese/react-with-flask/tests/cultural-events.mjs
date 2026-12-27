import assert from "node:assert/strict";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { createServer } from "vite";

const events = [
  {
    slug: "first-cultural-celebration", image: "hc-event-2023.webp", venue: "Washington, DC",
    en: ["August 2023", "Calligraphy, acrobatics, tea and Chinese food brought more than 12 families together."],
    zh: ["2023 年 8 月", "12 余组家庭共同体验书法、杂技、茶艺与中国美食。"],
  },
  {
    slug: "year-of-the-dragon", image: "hc-event-2024.webp", venue: "Martin Luther King Jr. Memorial Library, DC",
    en: ["February 2024", "Over 30 families and 100 attendees explored Hanfu, traditional clay art, zodiac stories and calligraphy."],
    zh: ["2024 年 2 月", "30 余组家庭、100 余位来宾体验汉服、传统泥塑、生肖故事与书法。"],
  },
  {
    slug: "lunar-new-year-grand-opening", image: "hc-event-2026.webp", venue: "The Yard, Washington, DC",
    en: ["February 2026", "We celebrated the Lunar New Year in our new home with our Hello Chinese community."],
    zh: ["2026 年 2 月", "我们与你好中文大家庭在自己的新家共同庆祝春节。"],
  },
  {
    slug: "terracotta-warriors", image: "hc-event-embassy.webp", venue: "Embassy of the People's Republic of China, Washington, DC",
    en: ["April 2026", "Our teaching team supported a special cultural event celebrating Chinese history and heritage."],
    zh: ["2026 年 4 月", "你好中文教师团队助力中国历史与文化遗产特色活动。"],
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
      const [date, description] = event[lang];
      const path = "/events/" + event.slug;
      const links = [...rows[i][1].matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gs)];
      assert.equal(links.length, 1, path);
      const [, href, card] = links[0];
      assert.equal(href, path);
      const title = text(card.match(/<h3\b[^>]*>(.*?)<\/h3>/s)?.[1] ?? "");
      assert.ok(title, path);
      assert.ok(!text(home).includes(description), "Homepage should omit " + description);
      const page = render(href);
      assert.equal(text(page.match(/<h1\b[^>]*>(.*?)<\/h1>/s)?.[1] ?? ""), title, path);
      assert.ok(text(page).includes(description), description);
      assert.match(page, /href="\/#cultural-events"/);
      for (const html of [card, page]) {
        assert.ok(text(html).includes(date), date);
        assert.ok(text(html).includes(event.venue), event.venue);
        assert.ok(html.match(/<img\b[^>]*>/g)?.some(img => img.includes("/assets/" + event.image)), event.image);
      }
    }
    console.log("PASS " + lang + " cultural timeline and four event pages");
  }
} finally {
  await server.close();
}
