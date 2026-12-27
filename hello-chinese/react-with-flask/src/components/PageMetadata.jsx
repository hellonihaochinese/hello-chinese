import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext";
import { pageInfo, tagType } from "../site/pageInfo";
import { classGroupPath } from "../site/classLinks";

// Match the initial static <head> on language changes and client-side navigation.
export default function PageMetadata() {
  const { lang } = useLanguage();
  const { pathname, hash } = useLocation();
  useEffect(() => {
    let canonical = document.head.querySelector('link[rel="canonical"]');
    const origin = canonical ? new URL(canonical.href).origin : window.location.origin;
    const info = pageInfo(classGroupPath(pathname, hash), lang, origin);
    document.title = info.title;
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.append(canonical);
    }
    canonical.href = info.url;
    for (const [key, value] of Object.entries(info.tags)) {
      const attr = tagType(key);
      let node = document.head.querySelector('meta[' + attr + '="' + key + '"]');
      if (!node) {
        node = document.createElement("meta");
        node.setAttribute(attr, key);
        document.head.append(node);
      }
      node.content = value;
    }
  }, [pathname, hash, lang]);
  return null;
}
