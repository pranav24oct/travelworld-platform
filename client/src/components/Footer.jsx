import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe2, Mail, Phone, MapPin, Send, CheckCircle2, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../utils/api';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setStatus(null);
    try {
      const data = await apiFetch('/search/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email, source: 'footer' }),
      });
      setStatus({ type: 'ok', text: data.message });
      setEmail('');
    } catch (err) {
      setStatus({ type: 'err', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="relative overflow-hidden bg-navy-950 text-slate-300 no-print">
      <div className="pointer-events-none absolute -top-24 left-1/3 h-64 w-64 rounded-full bg-skybrand-500/15 blur-3xl" />
      <div className="section-wrap py-16">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Brand */}
          <div className="lg:col-span-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-skybrand-400 to-skybrand-600 text-white">
                <Globe2 className="h-5 w-5" />
              </span>
              <span className="text-xl font-extrabold text-white">
                Travel<span className="text-skybrand-400">World</span>
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              Your complete travel ecosystem for discovering iconic destinations across India and the globe, planning
              smarter itineraries, comparing transparent packages, and organizing effortless group adventures.
            </p>
            <div className="mt-6 space-y-2.5 text-sm">
              <div className="flex items-center gap-2.5 text-slate-300">
                <Mail className="h-4 w-4 text-skybrand-400" />
                <span>hello@travelworld.example</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-300">
                <Phone className="h-4 w-4 text-skybrand-400" />
                <span>+91 98765 00000 (24/7 Trip Support)</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-300">
                <MapPin className="h-4 w-4 text-skybrand-400" />
                <span>Marine Drive, Mumbai, India</span>
              </div>
            </div>
          </div>

          {/* Explore */}
          <div className="lg:col-span-2">
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">Explore</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/destinations" className="hover:text-skybrand-400 transition">Destinations</Link></li>
              <li><Link to="/best-places" className="hover:text-skybrand-400 transition">Best Places</Link></li>
              <li><Link to="/packages" className="hover:text-skybrand-400 transition">Travel Packages</Link></li>
              <li><Link to="/best-time" className="hover:text-skybrand-400 transition">Best Time to Travel</Link></li>
              <li><Link to="/gallery" className="hover:text-skybrand-400 transition">Photo Gallery</Link></li>
            </ul>
          </div>

          {/* Planning Tools */}
          <div className="lg:col-span-2">
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">Trip Tools</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/planner" className="hover:text-skybrand-400 transition">Smart Trip Planner</Link></li>
              <li><Link to="/custom-trip" className="hover:text-skybrand-400 transition">Custom Builder</Link></li>
              <li><Link to="/custom-trip?tab=budget" className="hover:text-skybrand-400 transition">Budget Calculator</Link></li>
              <li><Link to="/live-search" className="hover:text-skybrand-400 transition">Flights &amp; Hotels</Link></li>
              <li><Link to="/map" className="hover:text-skybrand-400 transition">Interactive Map</Link></li>
              <li><Link to="/groups" className="hover:text-skybrand-400 transition">Group Trips</Link></li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-4">
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">Stay Inspired</h4>
            <p className="mt-3 text-sm text-slate-400">
              Receive seasonal recommendations, off-beat guides, and transparent fare alerts.
            </p>
            <form onSubmit={handleSubscribe} className="mt-4 flex gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-full border border-white/15 bg-white/10 px-4 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-skybrand-400 focus:outline-none focus:ring-2 focus:ring-skybrand-500/30"
              />
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex shrink-0 items-center justify-center rounded-full bg-skybrand-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-skybrand-400 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
            {status && (
              <p className={`mt-2.5 flex items-center gap-1.5 text-xs ${status.type === 'ok' ? 'text-emerald-400' : 'text-rose-400'}`}>
                {status.type === 'ok' && <CheckCircle2 className="h-3.5 w-3.5" />}
                {status.text}
              </p>
            )}

            <div className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-400">
              <Link to="/about" className="hover:text-skybrand-400">About Us</Link>
              <Link to="/contact" className="hover:text-skybrand-400">Contact Us</Link>
              <Link to="/faqs" className="hover:text-skybrand-400">FAQs</Link>
              <Link to="/booking" className="hover:text-skybrand-400">Track Booking</Link>
              <Link to="/refunds" className="hover:text-skybrand-400">Refunds</Link>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} TravelWorld. All rights reserved.</p>
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1 text-slate-300">
            <ShieldCheck className="h-3.5 w-3.5 text-skybrand-400" />
            Development Mode: Displayed fares &amp; sample inventory are estimated unless live provider keys are active.
          </p>
        </div>
      </div>
    </footer>
  );
}
