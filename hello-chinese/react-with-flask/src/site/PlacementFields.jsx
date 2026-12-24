import { useId } from "react";
import { useLanguage } from "../i18n/LanguageContext";
import { grades, programs, years } from "./placementFields.js";
import "./placementFields.css";

export default function PlacementFields({ values, onChange, errors = {} }) {
  const { lang } = useLanguage();
  const c = (en, zh) => lang === "zh" ? zh : en;
  const prefix = useId();
  const yesNo = [[true, "Yes", "是"], [false, "No", "否"]];

  function bindings(name) {
    return {
      name, required: true,
      "aria-invalid": errors[name] ? true : undefined,
      "aria-describedby": errors[name] ? prefix + name + "-error" : undefined,
    };
  }

  function message(name) {
    return errors[name] && <p className="hc-placement-error-text" id={prefix + name + "-error"}>
      {errors[name]}
    </p>;
  }

  function field(name, label, props) {
    const id = prefix + name;
    const control = {
      ...bindings(name), id, value: values[name] ?? "",
      onChange: event => onChange(name, event.target.value),
    };
    return <div className="hc-placement-field">
      <label htmlFor={id}>{label}</label>
      {name === "grade" || name === "mathGrade" ? (
        <select {...control}>
          <option value="">{c("Select a grade", "请选择年级")}</option>
          {grades.map(([en, zh]) => <option key={en} value={en}>{c(en, zh)}</option>)}
        </select>
      ) : <input type="text" {...control} {...props}/>}
      {message(name)}
    </div>;
  }

  function choices(name, label, options) {
    return <fieldset className="hc-placement-choices">
      <legend>{label}</legend>
      <div className="hc-placement-options" data-field={name}>
        {options.map(([value, en, zh]) => <label className="hc-placement-option" key={String(value)}>
          <input type="radio" {...bindings(name)} value={String(value)}
            checked={values[name] === value} onChange={() => onChange(name, value)}/>
          <span>
            <svg viewBox="0 0 16 16" aria-hidden="true" width="17" height="17">
              <path d="M3.5 8l3 3 6-6" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            {c(en, zh)}
          </span>
        </label>)}
      </div>
      {message(name)}
    </fieldset>;
  }

  return <div className="hc-placement-fields">
    <div className="hc-placement-pair">
      {field("parentName", c("Parent Name", "家长姓名"), { maxLength: 100, autoComplete: "name" })}
      {field("email", c("Email", "电子邮箱"), { type: "email", maxLength: 254, autoComplete: "email" })}
      {field("childName", c("Child's Name", "孩子姓名"), { maxLength: 100, autoComplete: "off" })}
      {field("age", c("Child's Age", "孩子年龄"), { type: "number", min: 2, max: 13, step: "any", inputMode: "decimal" })}
    </div>

    {choices("familyType", c("Is your family new to Hello Chinese?", "您家是第一次参加你好中文的课程吗？"), [
      ["new", "New to Hello Chinese", "新学员家庭"], ["returning", "Returning Family", "老学员家庭"],
    ])}
    {values.familyType === "new" && <>
      <div className="hc-placement-pair">
        {field("school", c("Current School", "就读学校"), { maxLength: 100 })}
        {field("grade", c("Grade", "年级"))}
      </div>
      {choices("studiedChinese", c("Has your child studied Chinese before?", "孩子以前学过中文吗？"), yesNo)}
      {values.studiedChinese === true && choices("chineseYears", c("How many years of Chinese learning?", "孩子学中文多久了？"), years)}
    </>}
    {values.familyType === "returning" && choices("program",
      c("Your child's current program", "孩子目前参加的课程"), programs.map(name => [name, name, name]))}

    <div className="hc-placement-math">
      {choices("math", c("Interested in math placement as well?", "您还希望孩子参加数学分班评估吗？"), yesNo)}
      {values.math === true && field("mathGrade", c("Your child's current grade", "孩子目前的年级"))}
    </div>
  </div>;
}
