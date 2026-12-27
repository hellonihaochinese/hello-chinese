import { useId } from "react";
import { trialSources } from "../data/discovery";
import "./DiscoveryFields.css";

export default function DiscoveryFields({ value, onChange }) {
  const hint = useId();
  const { source = "", detail = "" } = value;
  const family = source === "family";
  return <div className="hc-discovery" lang="en">
    <label>
      How did you hear about Hello Chinese?
      <select name="discoverySource" required value={source}
        onChange={event => onChange({source: event.target.value})}>
        <option value="">Choose an option</option>
        {trialSources.map(([id, label]) =>
          <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
    {(family || source === "other") && <label key={source}>
      {family ? "Referring parent’s or student’s name" : "Where did you hear about us?"}
      <input name={family ? "referrerName" : "sourceOther"} type="text" autoComplete="off"
        required maxLength={100} pattern=".*\S.*" value={detail}
        aria-describedby={family ? hint : undefined}
        onChange={event => onChange({source, detail: event.target.value})}/>
    </label>}
    {family && <p id={hint}>Please enter one full name so we can identify the family.</p>}
  </div>;
}
