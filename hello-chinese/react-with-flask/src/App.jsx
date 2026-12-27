import { lazy, Suspense } from "react";
import {
  BrowserRouter,
  HashRouter,
  Outlet,
  useMatch,
  Routes,
  Route,
  Navigate
} from "react-router-dom";
import { useSundayEnrollmentOpen } from "./data/useSchoolDay";
import { LanguageProvider } from "./i18n/LanguageContext";

// import Home from "./pages/Home";
// import About from "./pages/About";
// import Classes from "./pages/Classes";
// import Book from "./pages/Book";
// import Calendar from "./pages/Calendar";
// import CulturalExperiences from "./pages/CulturalExperiences";
// import HelloJourney from "./pages/HelloJourney";

import EnrollOverview from "./pages/EnrollOverview";
import EnrollSaturday from "./pages/EnrollSaturday";
import EnrollPrivate from "./pages/EnrollPrivate";
import EnrollSundayProgram from "./pages/EnrollSundayProgram";
import EnrollStepIn from "./pages/EnrollStepIn";
import EnrollStepUp from "./pages/EnrollStepUp";
import EnrollStepBeyond from "./pages/EnrollStepBeyond";
import EnrollMath from "./pages/EnrollMath";
import EnrollSelectDates from "./pages/EnrollSelectDates";
import EnrollRegistration from "./pages/EnrollRegistration";
import Terms from "./pages/Terms";
import StudyTourInterest from "./site/StudyTourInterest";

import { SiteLayout, SiteHome, SitePrograms, SiteWeekend, SiteCampus, SitePersonalized, SiteWhy, SiteFAQ, SiteAbout, SiteTrial, SiteCelebration, SitePastEvent } from "./site/Site";
import TestingPage from "./site/TestingPage";
import TestingInquiry from "./site/TestingInquiry";
import PageMetadata from "./components/PageMetadata";
import ScrollToTop from "./components/ScrollToTop";
const EnrollPersonalized = lazy(() => import("./pages/EnrollPersonalized"));
const applicationPage = <Suspense fallback={<div className="hc-site" role="status">Loading… / 加载中…</div>}>
  <EnrollPersonalized />
</Suspense>;
const PlacementPage = lazy(() => import("./site/PlacementPage"));
const Router = import.meta.env.MODE === "hc-preview" ? HashRouter : BrowserRouter;

// Old bookmarks must not reopen a term after the final date in Washington.
function SundayEnrollmentGate() {
  const overview = useMatch("/Enroll");
  const enrolling = useSundayEnrollmentOpen();
  if (enrolling) return <Outlet/>;
  return <Navigate replace to={overview ? "/programs" : "/programs/weekend/dc-the-yard"}/>;
}

function App() {
  return (
    <LanguageProvider>
      <Router>
      <ScrollToTop />
        <PageMetadata />
        <Routes>
          {/* <Route path="/" element={<Home />} />
          <Route path="/About" element={<About />} />
          <Route path="/Classes" element={<Classes />} />
          <Route path="/Book" element={<Book />} />
          <Route path="/Calendar" element={<Calendar />} />
          <Route path="/Chat" element={<Chat />} />
          <Route path="/CulturalExperiences" element={<CulturalExperiences />} />
          <Route path="/HelloJourney" element={<HelloJourney />} /> */}

          <Route element={<SiteLayout />}>
            <Route path="/" element={<SiteHome />} />
            <Route path="/events/:slug" element={<SitePastEvent />} />
            <Route path="/programs" element={<SitePrograms />} />
            <Route path="/programs/weekend" element={<SiteWeekend />} />
            <Route path="/programs/weekend/:campusId" element={<SiteCampus />} />
            <Route path="/programs/personalized" element={<SitePersonalized />} />
            <Route path="/programs/personalized/online-classes" element={<SitePersonalized />} />
            <Route path="/programs/personalized/in-person-classes" element={<SitePersonalized />} />
            <Route path="/yct-hsk" element={<TestingPage />} />
            <Route path="/yct-hsk/inquiry" element={<TestingInquiry />} />
            <Route path="/why-hello-chinese" element={<SiteWhy />} />
            <Route path="/faq" element={<SiteFAQ />} />
            <Route path="/about-us" element={<SiteAbout />} />
            <Route path="/study-tour-interest" element={<StudyTourInterest />} />
            <Route path="/events/lunar-new-year" element={<SiteCelebration />} />
            <Route path="/free-trial" element={<SiteTrial />} />
          </Route>
          <Route path="/placement" element={
            <Suspense fallback={<div className="hc-site" role="status">Loading… / 加载中…</div>}>
              <PlacementPage />
            </Suspense>
          } />
          <Route path="/Enroll/Saturday" element={<EnrollSaturday />} />
          <Route path="/Enroll/Private" element={<EnrollPrivate />} />
          <Route path="/Enroll/Personalized" element={applicationPage} />
          <Route path="/programs/weekend/:campusId/apply" element={applicationPage} />
          <Route element={<SundayEnrollmentGate/>}>
            <Route path="/Enroll" element={<EnrollOverview />} />
            <Route path="/Enroll/Sunday" element={<EnrollSundayProgram />} />
            <Route path="/Enroll/Step-In" element={<EnrollStepIn />} />
            <Route path="/Enroll/Step-Up" element={<EnrollStepUp />} />
            <Route path="/Enroll/Math" element={<EnrollMath />} />
            <Route path="/Enroll/Step-Beyond" element={<EnrollStepBeyond />} />
            <Route path="/Enroll/Sundays" element={<EnrollSelectDates />} />
            <Route path="/Enroll/Registration" element={<EnrollRegistration />} />
          </Route>
          <Route path="/FreeTrial" element={<Navigate to="/free-trial?program=dc-the-yard" replace />} />
          <Route path="/Terms" element= {<Terms />} />
          
        </Routes>
      </Router>
    </LanguageProvider>
  );
}

export default App;
