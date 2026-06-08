// Root router — public routes wrapped in Layout, portal routes in PortalLayout.
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./components/ui/Toast";

import Layout from "./components/layout/Layout";
import PortalLayout from "./components/portal/PortalLayout";

// Public pages
import Home from "./pages/public/Home";
import Academics from "./pages/public/Academics";
import Research from "./pages/public/Research";
import ResearchGroups from "./pages/public/ResearchGroups";
import Mentors from "./pages/public/Mentors";
import Students from "./pages/public/Students";
import MemberProfile from "./pages/public/MemberProfile";
import AboutSociety from "./pages/public/AboutSociety";
import SocietyActivities from "./pages/public/SocietyActivities";
import ManagementCommittee from "./pages/public/ManagementCommittee";
import Gallery from "./pages/public/Gallery";
import RecentNews from "./pages/public/RecentNews";
import NewsDetail from "./pages/public/NewsDetail";
import Contact from "./pages/public/Contact";
import ResetPassword from "./pages/public/ResetPassword";
import GroupPublications from "./pages/public/GroupPublications";
import NotFound from "./pages/NotFound";

// Portal pages
import Dashboard from "./pages/portal/Dashboard";
import ResourceHub from "./pages/portal/ResourceHub";
import MyRepository from "./pages/portal/MyRepository";
import ResearchGroupSpace from "./pages/portal/ResearchGroupSpace";
import PeopleDirectory from "./pages/portal/PeopleDirectory";
import NoticeBoard from "./pages/portal/NoticeBoard";
import MyProfile from "./pages/portal/MyProfile";
import Settings from "./pages/portal/Settings";
import AdminPanel from "./pages/portal/AdminPanel";
import AssetRegistry from "./pages/portal/AssetRegistry";
import DocumentRegistry from "./pages/portal/DocumentRegistry";
import HotTopics from "./pages/portal/HotTopics";

// New public pages
import Elections from "./pages/public/Elections";
import Conduct from "./pages/public/Conduct";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            {/* Public routes */}
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/academics" element={<Academics />} />
              <Route path="/research" element={<Research />} />
              <Route path="/research-groups" element={<ResearchGroups />} />
              <Route path="/members/mentors" element={<Mentors />} />
              <Route path="/members/students" element={<Students />} />
              <Route path="/members/students/:id" element={<MemberProfile />} />
              <Route path="/robita/about" element={<AboutSociety />} />
              <Route path="/robita/activities" element={<SocietyActivities />} />
              <Route path="/robita/committee" element={<ManagementCommittee />} />
              <Route path="/gallery" element={<Gallery />} />
              <Route path="/news" element={<RecentNews />} />
              <Route path="/news/:id" element={<NewsDetail />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/research-groups/:groupId/publications" element={<GroupPublications />} />
              <Route path="/elections" element={<Elections />} />
              <Route path="/conduct" element={<Conduct />} />
            </Route>

            {/* Portal routes */}
            <Route element={<PortalLayout />}>
              <Route path="/portal/dashboard" element={<Dashboard />} />
              <Route path="/portal/resources" element={<ResourceHub />} />
              <Route path="/portal/repository" element={<MyRepository />} />
              <Route path="/portal/research-group" element={<ResearchGroupSpace />} />
              <Route path="/portal/people" element={<PeopleDirectory />} />
              <Route path="/portal/notices" element={<NoticeBoard />} />
              <Route path="/portal/profile" element={<MyProfile />} />
              <Route path="/portal/settings" element={<Settings />} />
              <Route path="/portal/admin" element={<AdminPanel />} />
              <Route path="/portal/assets" element={<AssetRegistry />} />
              <Route path="/portal/documents" element={<DocumentRegistry />} />
              <Route path="/portal/hot-topics" element={<HotTopics />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
