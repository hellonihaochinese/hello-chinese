import { NavLink } from "react-router-dom";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import { useLanguage } from "../i18n/LanguageContext";
import "../styles/variables.css";
import "./EnrollPersonalized.css";

const CONTACT = "hello.nihao.chinese@gmail.com";

const PROGRAMS = [
  {
    id: "online",
    options: [
      { id: "group", subject: "Online Group Chinese Class Inquiry" },
      { id: "onlineIndividual", subject: "Online One-on-One Chinese Class Inquiry" },
    ],
  },
  {
    id: "private",
    options: [
      { id: "chinese", to: "/Enroll/Private" },
      { id: "math", subject: "Private Math Lesson Inquiry" },
    ],
  },
];

function EnrollPersonalized() {
  const { t } = useLanguage();
  const copy = (key) => t(`enrollPersonalized.${key}`);

  return (
    <div className="personalized-page">
      <NavBar />
      <main>
        <section className="personalized-header">
          <div className="personalized-wrap">
            <NavLink to="/" className="personalized-back">
              {t("enrollCommon.backToPrograms")}
            </NavLink>
            <h1>{copy("title")}</h1>
            <p>{copy("desc")}</p>
          </div>
        </section>

        <div className="personalized-wrap personalized-content">
          <div className="personalized-grid">
            {PROGRAMS.map((program) => (
              <section
                key={program.id}
                className="personalized-category"
                aria-labelledby={`personalized-${program.id}`}
              >
                <header className="personalized-category__head">
                  <h2 id={`personalized-${program.id}`}>{copy(`${program.id}Title`)}</h2>
                  <p>{copy(`${program.id}Desc`)}</p>
                </header>
                <div className="personalized-category__options">
                  {program.options.map((option) => (
                    <article className="personalized-option" key={option.id}>
                      <h3>{copy(`${option.id}Title`)}</h3>
                      <p>{copy(`${option.id}Desc`)}</p>
                      {option.to ? (
                        <NavLink to={option.to} className="personalized-action">
                          {copy("privateCta")} <span aria-hidden="true">→</span>
                        </NavLink>
                      ) : (
                        <a
                          href={`mailto:${CONTACT}?subject=${encodeURIComponent(option.subject)}`}
                          className="personalized-action"
                        >
                          {copy("emailCta")} <span aria-hidden="true">→</span>
                        </a>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
          <p className="personalized-contact">{copy("contactNote")}</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default EnrollPersonalized;
