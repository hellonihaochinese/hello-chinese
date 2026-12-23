import assert from "node:assert/strict";
import React from "react";
import {createServer} from "vite";
import {renderToStaticMarkup} from "react-dom/server";
import {MemoryRouter, Routes, Route} from "react-router-dom";
const h = React.createElement;
const server = await createServer({server:{middlewareMode:true}, appType:"custom"});
try {
  globalThis.localStorage = {getItem(){return "en";},setItem(){}};
  const m = await server.ssrLoadModule("/src/site/Site.jsx");
  const {LanguageProvider} = await server.ssrLoadModule("/src/i18n/LanguageContext.jsx");
  const routes = [
    ["/",m.SiteHome,"Meet the World"],
    ["/programs",m.SitePrograms,"Personalized Programs"],
    ["/programs/weekend",m.SiteWeekend,"DC East Market (The Yard)"],
    ["/programs/weekend/dc-the-yard",m.SiteCampus,"Sunday Programs"],
    ["/programs/weekend/georgetown",m.SiteCampus,"Georgetown"],
    ["/programs/weekend/silver-spring",m.SiteCampus,"Silver Spring"],
    ["/programs/weekend/rockville",m.SiteCampus,"Rockville"],
    ["/programs/personalized",m.SitePersonalized,"In-Person Private Classes"],
    ["/why-hello-chinese",m.SiteWhy,"Learning Pathway"],
    ["/faq",m.SiteFAQ,"Frequently Asked Questions"],
    ["/about-us",m.SiteAbout,"Our Mission"],
    ["/free-trial?program=rockville",m.SiteTrial,"Submit Request"],
  ];
  for (const [path, component, expected] of routes) {
    const routePath = path.startsWith("/programs/weekend/") ? "/programs/weekend/:campusId" : path.split("?")[0];
    const markup = renderToStaticMarkup(h(LanguageProvider,null,h(MemoryRouter,{initialEntries:[path]},h(Routes,null,h(Route,{element:h(m.SiteLayout)},h(Route,{path:routePath,element:h(component)}))))));
    assert.ok(markup.includes(expected), path);
    assert.ok(markup.includes("hello.nihao.chinese@gmail.com"), path);
    const nav = markup.match(/<nav class="hc-nav"[^>]*>[\s\S]*?<\/nav>/)?.[0];
    assert.ok(nav, "main nav");
    for(const name of ["Our Programs","Why Hello Chinese","Parents FAQ","About Us","Book Free Trial"]) assert.ok(nav.includes(name), name);
    assert.ok(nav.includes('href="/about-us"'), "About Us link");
    if (path === "/") {
      for (const name of ["DC East Market (The Yard)","Other Locations","Georgetown","Silver Spring","Rockville","Personalized Programs","Why Hello Chinese"]) assert.ok(markup.includes(name),name);
    }
    if (path === "/programs/weekend/dc-the-yard") {
      assert.ok(markup.includes('href="/Enroll/Sunday"'), "legacy Sunday registration retained");
      assert.ok(markup.includes('href="/FreeTrial"'), "legacy dated trial retained");
    }
    if (path === "/programs/personalized") assert.ok(markup.includes('href="/Enroll/Personalized"'), "latest personalized prices reachable");
    if(path.includes("program=rockville")) {
      assert.ok(markup.includes('value="rockville" selected=""'));
      assert.ok(markup.includes('href="/FreeTrial"'));
    }
    console.log("PASS",path);
  }
  globalThis.localStorage.getItem = () => "zh";
  const chinese = renderToStaticMarkup(h(LanguageProvider,null,h(MemoryRouter,{initialEntries:["/"]},h(Routes,null,h(Route,{element:h(m.SiteLayout)},h(Route,{path:"/",element:h(m.SiteHome)}))))));
  assert.ok(chinese.includes("其他教学点") && chinese.includes("个性化课程") && chinese.includes("免费试听"));
  assert.ok(chinese.includes("我们的课程") && chinese.includes("家长常见问题") && chinese.includes("关于我们") && chinese.includes("预约免费试听"));
  console.log("PASS Chinese homepage and updated bilingual navigation");
} finally {await server.close();}
