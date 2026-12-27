import { grades, validGrade } from "../data/grades";
import { useLanguage } from "../i18n/LanguageContext";

export default function MathGradeSelect({ value, onChange, ...props }) {
  const { lang, t } = useLanguage();
  return (
    <select name="mathGrade" required value={validGrade(value) ? value : ""} onChange={onChange} {...props}>
      <option value="">{t("enrollDates.gradePlaceholder")}</option>
      {grades.map(([en, zh]) => (
        <option key={en} value={en}>{lang === "zh" ? zh : en}</option>
      ))}
    </select>
  );
}
