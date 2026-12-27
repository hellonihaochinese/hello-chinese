import { pageInfo, pagePaths, publicPaths, canIndex, tagType, siteName } from "../src/site/pageInfo.js";

const live = "https://hellochinese.info";
const staging = "https://hello-chinese-staging-frontend.onrender.com";
const escape = value => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

export function siteOrigin(env) {
  // Never let the staging service publish production canonicals or indexable pages.
  const test = /staging|preview|localhost|127\.0\.0\.1/i.test([env.VITE_API_URL, env.RENDER_EXTERNAL_URL].join(" "));
  const url = new URL(env.VITE_SITE_URL || (test ? staging : live));
  if (url.protocol !== "https:" || url.username || url.password || url.href !== url.origin + "/") {
    throw new Error("VITE_SITE_URL must be the HTTPS site origin without a path, query or credentials.");
  }
  return test && canIndex(url.origin) ? staging : url.origin;
}

function withHead(html, path, origin) {
  const { title, url, tags } = pageInfo(path, "en", origin);
  const head = [
    '<title>' + escape(title) + '</title>',
    '<link rel="canonical" href="' + escape(url) + '" />',
    ...Object.entries(tags).map(([key, value]) =>
      '<meta ' + tagType(key) + '="' + key + '" content="' + escape(value) + '" />'),
    '<script type="application/ld+json">' + JSON.stringify({
      "@context": "https://schema.org", "@type": "EducationalOrganization",
      name: siteName, alternateName: "你好中文", url: origin + "/", logo: origin + "/logo-panda.png",
    }) + '</script>',
  ].join("\n    ");
  return html.replace("<title>Hello Chinese</title>", () => head);
}

// Robots that never execute React still get a route-specific document at the
// original URL. Keep one shared set of hashed JS and CSS assets across pages.
export function pageHeads() {
  let origin;
  return {
    name: "hello-chinese-page-heads",
    enforce: "post",
    apply: "build",
    configResolved(config) {
      origin = siteOrigin({...config.env, RENDER_EXTERNAL_URL: process.env.RENDER_EXTERNAL_URL});
    },
    generateBundle(_, bundle) {
      const index = bundle["index.html"];
      const html = index.source;
      if (!html.includes("<title>Hello Chinese</title>")) throw new Error("Missing site title in index.html");
      const write = (fileName, source) => this.emitFile({type:"asset", fileName, source});
      for (const path of pagePaths) {
        const content = withHead(html, path, origin);
        if (path === "/") index.source = content;
        else write(path.slice(1) + "/index.html", content);
      }
      // Some saved enrollment links use lower-case paths. On Linux these
      // would otherwise miss their mixed-case directory and return a 404.
      write("serve.json", JSON.stringify({
        directoryListing: false,
        rewrites: pagePaths.filter(path => path !== path.toLowerCase()).map(path => ({
          source: path.toLowerCase(), destination: path + "/index.html",
        })),
      }));
      const indexable = canIndex(origin);
      write("robots.txt", "User-agent: *\nAllow: /\n" + (indexable ? "Sitemap: " + origin + "/sitemap.xml\n" : ""));
      if (indexable) write("sitemap.xml", [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...publicPaths.map(path => "  <url><loc>" + escape(origin + path) + "</loc></url>"),
        "</urlset>", "",
      ].join("\n"));
    },
  };
}
