import { useLocation, useParams } from "react-router-dom";
import { campuses, personalized } from "./siteData";

// Direct links have distinct server-visible paths. Keep old fragment bookmarks working.
const classRoot = "/programs/personalized";
export const classPath = group => classRoot + "/" + group.id;
export function classGroupPath(pathname, hash) {
  const path = pathname.replace(/\/+$/, "");
  if (path !== classRoot) return path || "/";
  const legacy = personalized.find(group => "#" + group.id === hash);
  return legacy ? classPath(legacy) : path;
}
export const applicationPath = id => "/Enroll/Personalized?course=" + encodeURIComponent(id);
export const tuitionPath = group => "/Enroll/Personalized" + (group ? "#" + group.tuition : "");

export const trialPath = id => "/free-trial" + (id ? "?program=" + encodeURIComponent(id) : "");

// Keep shared trial links scoped to a valid campus on the current route.
export function useCampusTrialPath() {
  const { campusId } = useParams();
  const { pathname, search } = useLocation();
  // The form is keyed by its original preset. A repeated tap must not reset edits.
  if (/^\/free-trial\/?$/i.test(pathname)) return pathname + search;
  return trialPath(campuses.find(campus => campus.id === campusId)?.id);
}

export function useClassGroup() {
  const { pathname, hash } = useLocation();
  const path = classGroupPath(pathname, hash);
  return personalized.find(group => classPath(group) === path);
}
