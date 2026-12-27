import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pageInfo, pagePaths, publicPaths, cover, tagType } from "../src/site/pageInfo.js";
import { siteOrigin } from "../scripts/pageHeads.js";

const production = "https://hellochinese.info";
const staging = "https://hello-chinese-staging-frontend.onrender.com";
const [dir = "dist", origin = production] = process.argv.slice(2);
const live = origin === production || origin === "https://www.hellochinese.info";
const read = path => readFileSync(join(dir, path), "utf8");
assert.equal(siteOrigin({ VITE_API_URL: "https://hello-chinese-staging-backend.onrender.com" }), staging);
assert.equal(siteOrigin({ VITE_SITE_URL: production, RENDER_EXTERNAL_URL: staging }), staging);
assert.equal(siteOrigin({ VITE_SITE_URL: production }), production);
assert.throws(() => siteOrigin({ VITE_SITE_URL: production + "/?email=private" }));
const escape = s => s.replaceAll("&", "&amp;");
for (const locale of ["en", "zh"]) {
  const unique = new Set();
  const descriptions = new Set();
  for (const path of pagePaths) {
    const { title, tags, url } = pageInfo(path, locale, origin);
    assert.equal(url, origin + path);
    assert.equal(tags["og:image"], origin + cover);
    assert.equal(tags["og:description"], tags.description);
    assert.equal(tags["og:title"], title);
    assert.equal(tags["twitter:card"], "summary_large_image");
    assert.equal(tags["og:locale"], locale === "zh" ? "zh_CN" : "en_US");
    assert.equal(tags.robots.startsWith("index,"), live && publicPaths.includes(path));
    assert(!unique.has(title), path + " duplicate title");
    assert(!descriptions.has(tags.description), path + " duplicate description");
    unique.add(title);
    descriptions.add(tags.description);
    if (locale === "zh") continue;
    const html = read(join(path, "index.html")).split("</head>")[0];
    assert.equal(html.split("<title>").length, 2);
    assert(html.includes("<title>" + escape(title) + "</title>"), path);
    assert(html.includes('<link rel="canonical" href="' + url + '"'), path);
    for (const [key, value] of Object.entries(tags)) {
      const attr = '<meta ' + tagType(key) + '="' + key + '"';
      assert.equal(html.split(attr).length, 2, path + " " + key);
      assert(html.includes(attr + ' content="' + escape(value) + '"'), path + " " + key);
    }
    const organization = JSON.parse(html.match(/application\/ld\+json">([^<]+)</)[1]);
    assert.equal(organization.logo, origin + "/logo-panda.png");
    assert(html.includes('type="module"'), path);
  }
}
assert(existsSync(join(dir, "logo-panda.png")));
assert.equal(readFileSync(join(dir, cover)).readUInt16BE(0), 0xffd8);
const config = JSON.parse(read("serve.json"));
assert(config.rewrites.some(r => r.source === "/enroll/sunday" && r.destination === "/Enroll/Sunday/index.html"));
assert.equal(read("robots.txt").includes("Sitemap: " + origin + "/sitemap.xml"), live);
assert.equal(existsSync(join(dir, "sitemap.xml")), live);
if (live) {
  const urls = [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.deepEqual(urls, publicPaths.map(path => origin + path));
  assert(!urls.some(u => /\/Enroll|\/placement|lunar-new-year$|\/apply$|[?#]/.test(u)));
}
console.log("PASS", origin, pagePaths.length, "initial HTML documents, en/zh titles and descriptions,", live ? publicPaths.length : 0, "indexable paths");
