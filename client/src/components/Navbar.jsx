import React, { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Globe2,
  Menu,
  X,
  ChevronDown,
  Heart,
  User,
  ShieldCheck,
  Sparkles,
  MapPin,
  Calculator,
  CalendarDays,
  Plane,
  Users,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const isHome = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setToolsOpen(false);
  }, [location.pathname]);

  const solidNav = !isHome || scrolled || mobileOpen;

  const toolLinks = [
    { to: '/planner', label: 'Smart Trip Planner', desc: 'Day-by-day AI-assisted itinerary', icon: Sparkles },
    { to: '/custom-trip', label: 'Custom Builder & Budget', desc: 'Build & calculate expenses', icon: Calculator },
    { to: '/best-time', label: 'Best Time to Travel', desc: 'Seasonal & festival picks', icon: CalendarDays },
    { to: '/live-search', label: 'Flights, Trains & Hotels', desc: 'Real-time provider adapters & PNR', icon: Plane },
    { to: '/map', label: 'Interactive Trip Map', desc: 'Routes, POIs & distances', icon: MapPin },
    { to: '/groups', label: 'Group Trip Manager', desc: 'Invite, RSVP & split costs', icon: Users },
  ];

  const linkClass = ({ isActive }) =>
    `text-sm font-semibold transition-colors ${
      solidNav
        ? isActive
          ? 'text-skybrand-600'
          : 'text-navy-900/80 hover:text-skybrand-600'
        : isActive
          ? 'text-skybrand-300'
          : 'text-white/90 hover:text-white'
    }`;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 no-print ${
        solidNav
          ? 'border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur-md'
          : 'bg-gradient-to-b from-navy-950/75 via-navy-950/35 to-transparent'
      }`}
    >
      <div className="section-wrap">
        <div className="flex h-20 items-center justify-between gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-skybrand-400 via-skybrand-500 to-navy-800 text-white shadow-soft transition-transform duration-300 group-hover:rotate-12">
              <Globe2 className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <span className={`text-lg font-extrabold tracking-tight ${solidNav ? 'text-navy-900' : 'text-white'}`}>
                Travel<span className="text-skybrand-500">World</span>
              </span>
              <span className={`block text-[10px] font-semibold uppercase tracking-[0.18em] ${solidNav ? 'text-slate-500' : 'text-skybrand-200'}`}>
                Curated Journeys
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden items-center gap-6 lg:flex">
            <NavLink to="/destinations" className={linkClass}>
              Destinations
            </NavLink>
            <NavLink to="/best-places" className={linkClass}>
              Best Places
            </NavLink>
            <NavLink to="/packages" className={linkClass}>
              Packages
            </NavLink>

            {/* Trip Tools Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setToolsOpen(true)}
              onMouseLeave={() => setToolsOpen(false)}
            >
              <button
                type="button"
                onClick={() => setToolsOpen((o) => !o)}
                className={`inline-flex items-center gap-1 text-sm font-semibold transition-colors ${
                  solidNav ? 'text-navy-900/80 hover:text-skybrand-600' : 'text-white/90 hover:text-white'
                }`}
              >
                Plan &amp; Tools
                <ChevronDown className={`h-4 w-4 transition-transform ${toolsOpen ? 'rotate-180' : ''}`} />
              </button>

              {toolsOpen && (
                <div className="absolute left-1/2 top-full w-[520px] -translate-x-1/2 pt-3">
                  <div className="grid grid-cols-2 gap-2 rounded-3xl border border-slate-200/90 bg-white p-3 shadow-elevated">
                    {toolLinks.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          className="flex items-start gap-3 rounded-2xl p-3 transition hover:bg-skybrand-50"
                        >
                          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-skybrand-100 text-skybrand-600">
                            <Icon className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="text-sm font-bold text-navy-900">{item.label}</div>
                            <div className="text-xs text-slate-500">{item.desc}</div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <NavLink to="/gallery" className={linkClass}>
              Gallery
            </NavLink>
            <NavLink to="/about" className={linkClass}>
              About
            </NavLink>
            <NavLink to="/contact" className={linkClass}>
              Contact
            </NavLink>
          </nav>

          {/* Desktop Actions */}
          <div className="hidden items-center gap-2.5 lg:flex">
            {user ? (
              <>
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                      solidNav
                        ? 'bg-navy-900 text-white hover:bg-navy-800'
                        : 'bg-white/15 text-white backdrop-blur hover:bg-white/25'
                    }`}
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-skybrand-300" />
                    Admin
                  </Link>
                )}
                <Link
                  to="/dashboard"
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition ${
                    solidNav ? 'bg-skybrand-50 text-navy-900 hover:bg-skybrand-100' : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  <User className="h-4 w-4 text-skybrand-500" />
                  <span className="max-w-[96px] truncate">{user.name.split(' ')[0]}</span>
                </Link>
                <button
                  type="button"
                  title="Log out"
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  className={`rounded-full p-2 transition ${
                    solidNav ? 'text-slate-500 hover:bg-slate-100 hover:text-rose-600' : 'text-white/80 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  solidNav ? 'text-navy-900 hover:bg-slate-100' : 'text-white hover:bg-white/15'
                }`}
              >
                Sign In
              </Link>
            )}
            <Link to="/booking" className="btn-primary px-5 py-2.5">
              Book Trip
            </Link>
          </div>

          {/* Mobile Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle menu"
            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl lg:hidden ${
              solidNav ? 'bg-slate-100 text-navy-900' : 'bg-white/15 text-white backdrop-blur'
            }`}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="max-h-[calc(100vh-5rem)] overflow-y-auto border-t border-slate-200 bg-white px-5 pb-6 pt-4 shadow-elevated lg:hidden">
          <div className="space-y-1">
            {[
              { to: '/', label: 'Home' },
              { to: '/destinations', label: 'Destinations' },
              { to: '/best-places', label: 'Best Places to Explore' },
              { to: '/packages', label: 'Travel Packages' },
              { to: '/gallery', label: 'Gallery' },
              { to: '/refunds', label: 'Refunds' },
              { to: '/faqs', label: 'FAQs' },
              { to: '/about', label: 'About Us' },
              { to: '/contact', label: 'Contact Us' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-navy-900 hover:bg-skybrand-50 hover:text-skybrand-700"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="mt-4 border-t border-slate-100 pt-4">
            <p className="mb-2 px-3 text-xs font-bold uppercase tracking-wider text-slate-400">Planning Suite</p>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {toolLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-navy-800 hover:bg-skybrand-50"
                  >
                    <Icon className="h-4 w-4 text-skybrand-500" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2 border-t border-slate-100 pt-4">
            {user ? (
              <div className="flex flex-wrap gap-2">
                <Link to="/dashboard" className="btn-outline flex-1">
                  <Heart className="h-4 w-4 text-rose-500" />
                  Dashboard
                </Link>
                {user.role === 'admin' && (
                  <Link to="/admin" className="btn-navy flex-1">
                    <ShieldCheck className="h-4 w-4" />
                    Admin
                  </Link>
                )}
              </div>
            ) : (
              <Link to="/login" className="btn-outline w-full">
                Sign In / Register
              </Link>
            )}
            <Link to="/booking" className="btn-primary w-full">
              Book Your Journey
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
