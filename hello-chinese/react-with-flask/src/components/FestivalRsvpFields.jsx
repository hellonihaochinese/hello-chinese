import React from "react";
import { useLanguage } from "../i18n/LanguageContext";
import { eventRsvpPayload } from "../data/enrollment";
import "./FestivalRsvpFields.css";

// One household RSVP, independent of every student's paid class selections.
export default function FestivalRsvpFields({ value, onChange }) {
  const { t } = useLanguage();
  const yes = value.responded && value.attending === true;
  const no = value.responded && value.attending === false;
  const rsvp = eventRsvpPayload(value);

  return (
    <fieldset className="festival-fields">
      <legend>{t("enrollDates.festivalQuestion")}</legend>
      <div className="festival-fields__choices">
        {[
          { isYes: true, selected: yes, text: "festivalYes" },
          { isYes: false, selected: no, text: "festivalNo" },
        ].map(({ isYes, selected, text }) => (
          <label className={`festival-choice${selected ? " festival-choice--selected" : ""}`} key={text}>
            <input type="radio" name="festival-attendance" checked={selected}
              onChange={() => onChange({
                responded: true, attending: isYes,
                ...(!isYes ? { adults: "0", children: "0" } : {}),
              })} />
            <span>{t(`enrollDates.${text}`)}</span>
          </label>
        ))}
      </div>
      {yes && (
        <>
          <div className="festival-fields__counts">
            <label>
              <span>{t("enrollReg.festivalAdults")}</span>
              <input type="number" min="0" step="1" inputMode="numeric" value={value.adults}
                onChange={(e) => onChange({ adults: e.target.value })} />
            </label>
            <label>
              <span>{t("enrollReg.festivalChildren")}</span>
              <input type="number" min="0" step="1" inputMode="numeric" value={value.children}
                onChange={(e) => onChange({ children: e.target.value })} />
            </label>
          </div>
          <p className="festival-fields__note" aria-live="polite">
            {rsvp ? t("enrollReg.festivalTotal", { n: rsvp.total }) : t("enrollReg.warnEventCount")}
          </p>
        </>
      )}
    </fieldset>
  );
}
