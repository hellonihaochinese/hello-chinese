export const trialSources = [
  ["family", "A Hello Chinese family"],
  ["friend", "Another friend or relative"],
  ["school", "School or teacher"],
  ["search", "Online search"],
  ["wechat", "WeChat"],
  ["social", "Other social media"],
  ["event", "Community event"],
  ["other", "Other"],
  ["unknown", "I’m not sure"],
];

// Send only the active choice, never a name left over from a different answer.
export function discoveryFields({source, detail} = {}) {
  if (!trialSources.some(([id]) => id === source)) throw new TypeError("Choose a source.");
  const discovery = {source};
  if (source === "family" || source === "other") {
    if (typeof detail !== "string" || !detail.trim() || detail.length > 100) {
      throw new TypeError("Provide referral or source details.");
    }
    discovery[source === "family" ? "referrerName" : "other"] = detail.trim();
  }
  return {discovery};
}
