import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Compass, ShieldCheck, HeartHandshake, Sparkles, Mail, Phone, MapPin, ChevronDown, CheckCircle2, Search } from 'lucide-react';
import { apiFetch } from '../utils/api';
import TravelMap from '../components/TravelMap';

export function AboutPage() {
  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-20">
      <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-skybrand-800 py-16 text-white">
        <div className="section-wrap max-w-4xl">
          <span className="inline-flex rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold text-skybrand-200">About TravelWorld</span>
          <h1 className="mt-4 font-display text-4xl font-bold sm:text-5xl">Crafted for Curious, Confident Travelers</h1>
          <p className="mt-4 text-base leading-relaxed text-skybrand-100/90">
            TravelWorld brings destination discovery, transparent package comparison, smart day-by-day itinerary
            planning, budget calculation, and group trip collaboration into one calm, trustworthy platform.
          </p>
        </div>
      </div>

      <div className="section-wrap mt-12 space-y-12">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            { icon: Compass, title: 'Curated Across 20+ Hubs', text: 'Ten iconic Indian regions and ten international favorites researched with attractions, hidden gems, food, culture, and safety advice.' },
            { icon: ShieldCheck, title: 'Radical Honesty in Booking', text: 'We never invent live flight inventory, hotel rooms, or fake payment confirmations. Every estimate and sandbox mode is labeled clearly.' },
            { icon: HeartHandshake, title: 'Built For Every Group', text: 'Dedicated all-inclusive itineraries tailored for families, friends, couples, solo explorers, student tours, and corporate teams.' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-3xl border border-slate-200 bg-white p-7 shadow-soft">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-skybrand-50 text-skybrand-600">
                  <Icon className="h-6 w-6" />
                </span>
                <h2 className="mt-4 text-lg font-extrabold text-navy-900">{item.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.text}</p>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col items-center justify-between gap-6 rounded-[2rem] bg-gradient-to-r from-navy-900 to-skybrand-700 p-10 text-white shadow-elevated md:flex-row">
          <div>
            <h3 className="font-display text-3xl font-bold">Ready to design your next escape?</h3>
            <p className="mt-1 text-sm text-skybrand-100">Use the Smart Trip Planner or send a custom booking request in minutes.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/planner" className="btn-primary bg-skybrand-400">
              <Sparkles className="h-4 w-4" /> Smart Trip Planner
            </Link>
            <Link to="/contact" className="inline-flex items-center rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-white hover:bg-white hover:text-navy-900">
              Contact Our Team
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: 'Trip Planning Enquiry', destination: '', message: '' });
  const [status, setStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setStatus(null);
    try {
      const res = await apiFetch('/search/enquiries', { method: 'POST', body: JSON.stringify(form) });
      setStatus({ ok: true, text: res.message });
      setForm({ name: '', email: '', phone: '', subject: 'Trip Planning Enquiry', destination: '', message: '' });
    } catch (err) {
      setStatus({ ok: false, text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-20">
      <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-skybrand-800 py-14 text-white">
        <div className="section-wrap">
          <h1 className="font-display text-4xl font-bold sm:text-5xl">Contact Us</h1>
          <p className="mt-2 max-w-xl text-sm text-skybrand-100/90">
            Have a question about packages, custom corporate offsites, or group bookings? Drop us a message — enquiries
            go directly to our admin console.
          </p>
        </div>
      </div>

      <div className="section-wrap mt-10 grid gap-8 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8 lg:col-span-7">
          <h2 className="text-xl font-extrabold text-navy-900">Send an Enquiry</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <input required placeholder="Your Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
            <input required type="email" placeholder="Email Address *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
            <input placeholder="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
            <input placeholder="Destination of Interest" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} className="input-field" />
          </div>
          <select value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="input-field">
            <option>Trip Planning Enquiry</option>
            <option>Family / Couple Package Quote</option>
            <option>Corporate / Student Group Booking</option>
            <option>Existing Booking Support</option>
          </select>
          <textarea required rows={4} placeholder="Tell us about your travel dates, group size, and questions..." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="input-field" />
          {status && (
            <p className={`flex items-center gap-1.5 text-xs font-semibold ${status.ok ? 'text-emerald-600' : 'text-rose-600'}`}>
              {status.ok && <CheckCircle2 className="h-4 w-4" />} {status.text}
            </p>
          )}
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Sending...' : 'Send Message'}
          </button>
        </form>

        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-soft text-sm">
            <h3 className="text-lg font-extrabold text-navy-900">TravelWorld Desk</h3>
            <div className="flex items-center gap-3"><Mail className="h-5 w-5 text-skybrand-600" /><span>hello@travelworld.example</span></div>
            <div className="flex items-center gap-3"><Phone className="h-5 w-5 text-skybrand-600" /><span>+91 98765 00000</span></div>
            <div className="flex items-center gap-3"><MapPin className="h-5 w-5 text-skybrand-600" /><span>Marine Drive, Mumbai, Maharashtra 400020</span></div>
          </div>
          <TravelMap
            center={[18.9432, 72.8235]}
            zoom={12}
            heightClass="h-[260px]"
            markers={[{ lat: 18.9432, lng: 72.8235, type: 'destination', title: 'TravelWorld HQ', subtitle: 'Marine Drive, Mumbai' }]}
          />
        </div>
      </div>
    </div>
  );
}

const FAQ_ITEMS = [
  { cat: 'Bookings', q: 'Does submitting the booking form instantly charge my card or confirm flights?', a: 'No. Submitting the form saves a Booking Request in our MongoDB database with status Pending Review. No real charge occurs unless a verified payment provider order is completed, and final confirmation is issued only after availability verification.' },
  { cat: 'Pricing', q: 'Why are prices labeled as "Estimated"?', a: 'Airline fares and hotel tariffs fluctuate dynamically. Until live supplier API keys (like Amadeus or a hotel partner) are connected, TravelWorld clearly labels all prices as estimated seasonal averages for full transparency.' },
  { cat: 'Payments', q: 'How does Razorpay payment integration work?', a: 'The backend implements official server-side order creation, HMAC SHA256 signature verification, and webhook signature validation. When Razorpay test/live keys are not set in `.env`, the UI uses a clearly labeled Sandbox Simulation mode with zero real charges.' },
  { cat: 'Groups', q: 'Can I invite friends and split trip costs?', a: 'Yes! Visit Group Trip Management after signing in to create a group trip, share an invite code, track member RSVPs, add shared itinerary items, and auto-calculate each participant’s balance.' },
  { cat: 'Planning', q: 'How does the Smart Trip Planner create itineraries?', a: 'It combines your chosen destination’s attractions, hidden gems, recommended activities, local cuisine, and daily budget tiers from our database to produce a tailored day-by-day schedule and expense breakdown.' },
  { cat: 'Packages', q: 'What is included in All-Inclusive Trip Packages?', a: 'Every package details 10 transparent items: transportation, hotel/resort stay, daily meals, local sightseeing, tour guide, entry tickets, activities, airport/station transfers, 24/7 assistance, and explicit exclusions & optional add-ons.' },
  { cat: 'Account', q: 'How do I save favorite destinations or trips?', a: 'Register or sign in to click the heart icon on any destination card or save generated itineraries from the Smart Trip Planner straight to your personal dashboard.' },
];

export function FaqsPage() {
  const [query, setQuery] = useState('');
  const [openIdx, setOpenIdx] = useState(0);

  const filtered = FAQ_ITEMS.filter(
    (f) =>
      f.q.toLowerCase().includes(query.toLowerCase()) ||
      f.a.toLowerCase().includes(query.toLowerCase()) ||
      f.cat.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-20">
      <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-skybrand-800 py-14 text-white">
        <div className="section-wrap max-w-3xl">
          <h1 className="font-display text-4xl font-bold sm:text-5xl">Frequently Asked Questions</h1>
          <div className="relative mt-6">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search bookings, payments, group trips, pricing..."
              className="w-full rounded-full bg-white py-3.5 pl-11 pr-5 text-sm text-navy-900 shadow-soft focus:outline-none focus:ring-4 focus:ring-skybrand-300"
            />
          </div>
        </div>
      </div>

      <div className="section-wrap mt-10 max-w-3xl space-y-3">
        {filtered.map((item, idx) => {
          const open = openIdx === idx;
          return (
            <div key={item.q} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <button
                type="button"
                onClick={() => setOpenIdx(open ? -1 : idx)}
                className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
              >
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-skybrand-600">{item.cat}</span>
                  <div className="font-bold text-navy-900">{item.q}</div>
                </div>
                <ChevronDown className={`h-5 w-5 shrink-0 text-slate-400 transition ${open ? 'rotate-180 text-skybrand-600' : ''}`} />
              </button>
              {open && <div className="border-t border-slate-100 px-6 py-4 text-sm leading-relaxed text-slate-600">{item.a}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
