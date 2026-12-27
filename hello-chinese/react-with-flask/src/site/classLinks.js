import { useLocation } from "react-router-dom";
import { personalized } from "./siteData";

// Keep existing footer links and bookmarks. No fragment means show both groups.
const fragment = group => "#" + group.id;
export const classPath = group => "/programs/personalized" + fragment(group);
export const applicationPath = id => "/Enroll/Personalized?course=" + encodeURIComponent(id);
export const tuitionPath = group => "/Enroll/Personalized" + (group ? "#" + group.tuition : "");

export function useClassGroup() {
  const { hash } = useLocation();
  return personalized.find(group => fragment(group) === hash);
}
