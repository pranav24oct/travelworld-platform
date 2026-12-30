import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Link } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AssistantDrawer from './components/AssistantDrawer';

import HomePage from './pages/HomePage';
import DestinationsPage from './pages/DestinationsPage';
import DestinationDetailPage from './pages/DestinationDetailPage';
import BestPlacesPage from './pages/BestPlacesPage';
import PackagesPage from './pages/PackagesPage';
import PackageDetailPage from './pages/PackageDetailPage';
import SmartPlannerPage from './pages/SmartPlannerPage';
import CustomTripBudgetPage from './pages/CustomTripBudgetPage';
import BestTimePage from './pages/BestTimePage';
import LiveSearchPage from './pages/LiveSearchPage';
import InteractiveMapPage from './pages/InteractiveMapPage';
import BookingPage from './pages/BookingPage';
import GroupTripsPage from './pages/GroupTripsPage';
import GalleryPage from './pages/GalleryPage';
import { AboutPage, ContactPage, FaqsPage } from './pages/InfoPages';
import { LoginPage, RegisterPage, ForgotPasswordPage } from './pages/AuthPages';
import DashboardPage from './pages/DashboardPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import InvoicePage from './pages/InvoicePage';
import RefundsPage from './pages/RefundsPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

function NotFoundPage() {
  return (
    <div className="flex min-h-[75vh] flex-col items-center justify-center bg-slate-50 px-4 pt-24 text-center">
      <div className="text-7xl font-extrabold text-skybrand-200">404</div>
      <h1 className="mt-2 font-display text-3xl font-bold text-navy-900">Looks like you wandered off the map</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">The page you are looking for does not exist or has moved.</p>
      <Link to="/" className="btn-primary mt-6">Back to Home</Link>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <div className="flex min-h-screen flex-col">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/destinations" element={<DestinationsPage />} />
              <Route path="/destinations/:slug" element={<DestinationDetailPage />} />
              <Route path="/best-places" element={<BestPlacesPage />} />
              <Route path="/packages" element={<PackagesPage />} />
              <Route path="/packages/:slug" element={<PackageDetailPage />} />
              <Route path="/planner" element={<SmartPlannerPage />} />
              <Route path="/custom-trip" element={<CustomTripBudgetPage />} />
              <Route path="/best-time" element={<BestTimePage />} />
              <Route path="/live-search" element={<LiveSearchPage />} />
              <Route path="/map" element={<InteractiveMapPage />} />
              <Route path="/booking" element={<BookingPage />} />
              <Route path="/bookings/:ref/invoice" element={<InvoicePage />} />
              <Route path="/refunds" element={<RefundsPage />} />
              <Route path="/groups" element={<GroupTripsPage />} />
              <Route path="/gallery" element={<GalleryPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/faqs" element={<FaqsPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </main>
          <Footer />
          <AssistantDrawer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
