import { NavLink } from "react-router-dom";
import { LOCATION } from "../data/enrollment";
import campusMap from "../assets/eastern-market-map.svg";
import logo from "../assets/logo-panda.png";
import { useLanguage } from "../i18n/LanguageContext";
import { translations } from "../i18n/translations";
import BrandName from "./BrandName";
import { useCampusTrialPath } from "../site/classLinks";
import "../styles/variables.css";
import "./Footer.css";

const YOUTUBE_URL = "https://www.youtube.com/@HelloChinese-ow3dw/videos";

const destination = encodeURIComponent(`${LOCATION.street}, ${LOCATION.city}`);
const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${destination}`;

function Footer() {
  const trial = useCampusTrialPath();
  const { t, lang } = useLanguage();
  const c = (en, zh) => lang === "zh" ? zh : en;

  return (
    <footer className="footer">
      <div className="footer__grid">
        <div className="footer__brandblock">
          <div className="footer__brand">
            <img className="footer__logo" src={logo} alt="" />
            <span className="footer__brand-text">
              <BrandName className="footer__brand-name" />
              <span className="footer__descriptor">{c("LANGUAGE LEARNING & CULTURAL EXCHANGE", "语言学习与跨文化交流")}</span>
            </span>
          </div>
          <p className="footer__tagline">
            <span lang="en">{translations.footer.tagline.en}</span>
            <span lang="zh-CN">{translations.footer.tagline.zh}！</span>
          </p>
          <a className="footer__youtube" href={YOUTUBE_URL} target="_blank" rel="noreferrer">
            <span className="footer__youtube-icon" aria-hidden="true">
              <svg width="20" height="14" viewBox="0 0 24 17" fill="none">
                <path d="M23.5 2.7A3 3 0 0 0 21.4.6C19.6 0 12 0 12 0S4.4 0 2.6.6A3 3 0 0 0 .5 2.7 31 31 0 0 0 0 8.5c0 2 .2 3.9.5 5.8a3 3 0 0 0 2.1 2.1C4.4 17 12 17 12 17s7.6 0 9.4-.6a3 3 0 0 0 2.1-2.1c.3-1.9.5-3.8.5-5.8s-.2-3.9-.5-5.8Z" fill="currentColor" />
                <path d="M9.6 12.1 15.9 8.5 9.6 4.9v7.2Z" fill="#fff" />
              </svg>
            </span>
            {t("footer.youtube")}
            <span className="footer__youtube-caret" aria-hidden="true">›</span>
          </a>
        </div>

        <div className="footer__col">
          <div className="footer__col-head">{t("footer.exploreHead")}</div>
          <NavLink to="/programs" className="footer__link">{t("footer.linkPrograms")}</NavLink>
          <NavLink to="/about-us" className="footer__link">{c("About Us","关于我们")}</NavLink>
          <NavLink to="/why-hello-chinese" className="footer__link">{c("Why Hello Chinese","为什么选择你好中文")}</NavLink>
          <NavLink to="/faq" className="footer__link">{c("Parents FAQ","家长常见问题")}</NavLink>
          <NavLink to={trial} className="footer__link">{t("footer.linkTrial")}</NavLink>
          <a href="mailto:hello.nihao.chinese@gmail.com" className="footer__link">{t("footer.linkContact")}</a>
          <NavLink to="/Terms" className="footer__link">{t("footer.linkTerms")}</NavLink>
        </div>

        <div className="footer__col">
          <div className="footer__col-head">{t("footer.programsHead")}</div>
          <NavLink to="/programs/weekend" className="footer__link">{c("Weekend Programs","周末课程")}</NavLink>
          <NavLink to="/programs/personalized/online-classes" className="footer__link">{c("Online Chinese Classes","线上中文课程")}</NavLink>
          <NavLink to="/programs/personalized/in-person-classes" className="footer__link">{c("In-Person Private Classes","线下一对一课程")}</NavLink>
          <NavLink to="/#cultural-events" className="footer__link">{c("Cultural Events","文化活动")}</NavLink>
          <NavLink to="/#china-study-tour" className="footer__link">{c("China Study Tour","中国文旅游学")}</NavLink>
          <NavLink to="/#yct-hsk" className="footer__link">YCT &amp; HSK</NavLink>
        </div>

        <div className="footer__col footer__col--contact">
          <div className="footer__col-head">{t("footer.contactHead")}</div>
          <a href="mailto:hello.nihao.chinese@gmail.com" className="footer__contact">
            <span className="footer__contact-icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
                <path d="m3 6 9 6.5L21 6" />
              </svg>
            </span>
            hello.nihao.chinese@gmail.com
          </a>
          <a href="tel:+13019195863" className="footer__contact">
            <span className="footer__contact-icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M6.5 3h3l1.5 4-2 1.5a12 12 0 0 0 6 6L16.5 12l4 1.5v3a2 2 0 0 1-2.2 2A17 17 0 0 1 3.5 5.2 2 2 0 0 1 5.5 3h1Z" />
              </svg>
            </span>
            301-919-5863
          </a>
          <a className="footer__map" href={directionsUrl} target="_blank" rel="noopener noreferrer">
            <img src={campusMap} width="340" height="220" loading="lazy"
              alt={c("Map showing The Yard near Eastern Market Metro", "位置示意图，邻近 Eastern Market 地铁站")} />
            <span className="footer__address">
              <strong>{c("The Yard · Flagship Campus", "The Yard · 旗舰教学点")}</strong>
              {LOCATION.street}<br />{LOCATION.city}
            </span>
            <span className="footer__directions">
              {c("Open in Google Maps", "用 Google 地图导航")}
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M3 13 13 3M3 3h10v10" />
              </svg>
            </span>
          </a>
        </div>
      </div>

      <div className="footer__bottom">
        <div className="footer__bottom-inner">
          <span>{c("© "+new Date().getFullYear()+" Hello Chinese. All rights reserved.", "© "+new Date().getFullYear()+" Hello Chinese 版权所有")}</span>
          <span className="footer__bottom-right">
            <span className="footer__zh">从你好开始，与世界相见</span>
            <span className="footer__bottom-divider" aria-hidden="true">|</span>
            <span className="footer__bottom-en">Meet the World Through Chinese.</span>
          </span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
