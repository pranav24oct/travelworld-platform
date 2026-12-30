import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Heart,
  Calendar,
  Sparkles,
  Users,
  Trash2,
  User as UserIcon,
  Bell,
  FileText,
  UserPlus,
  CheckCircle2,
  Plane,
  Building2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../utils/api';
import { formatINR, formatDate } from '../utils/format';
import { LoadingState } from '../components/LoadingState';

export default function DashboardPage() {
  const { user, loading: authLoading, refreshUser, toggleWishlist } = useAuth();
  const [tab, setTab] = useState('bookings');
  const [bookingFilter, setBookingFilter] = useState('all');
  const [bookings, setBookings] = useState([]);
  const [savedTrips, setSavedTrips] = useState([]);
  const [groups, setGroups] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [profile, setProfile] = useState({ name: '', phone: '', city: '', currency: 'INR' });
  const [travellerForm, setTravellerForm] = useState({ fullName: '', dateOfBirth: '', gender: 'Male', nationality: 'IN', berthPreference: '' });
  const [verifyToken, setVerifyToken] = useState('');
  const [emailForm, setEmailForm] = useState({ newEmail: '', currentPassword: '' });
  const [passForm, setPassForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [toast, setToast] = useState(null);

  const showToast = (text, ok = true) => {
    setToast({ text, ok });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = async () => {
    if (!user) return;
    const [b, t, g, n] = await Promise.all([
      apiFetch('/bookings/my'),
      apiFetch('/planner/saved'),
      apiFetch('/groups'),
      apiFetch('/auth/notifications'),
    ]);
    setBookings(b.bookings || []);
    setSavedTrips(t.trips || []);
    setGroups(g.groups || []);
    setNotifications(n.notifications || []);
  };

  useEffect(() => {
    if (!user) return;
    setProfile({
      name: user.name || '',
      phone: user.phone || '',
      city: user.city || '',
      currency: user.preferences?.currency || 'INR',
    });
    loadAll().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (authLoading) return <div className="pt-28"><LoadingState /></div>;
  if (!user) return <Navigate to="/login?next=/dashboard" replace />;

  const handleCancelBooking = async (ref) => {
    const reason = window.prompt('Optional reason for cancellation request:') || 'Customer requested cancellation';
    const res = await apiFetch(`/bookings/${ref}/cancel`, { method: 'POST', body: JSON.stringify({ reason }) });
    setBookings((prev) => prev.map((b) => (b.bookingRef === ref ? res.booking : b)));
    showToast(`Cancellation requested for ${ref}.`);
  };

  const handleAddTraveller = async (e) => {
    e.preventDefault();
    await apiFetch('/auth/travellers', { method: 'POST', body: JSON.stringify(travellerForm) });
    setTravellerForm({ fullName: '', dateOfBirth: '', gender: 'Male', nationality: 'IN', berthPreference: '' });
    await refreshUser();
    showToast('Saved traveller added!');
  };

  const handleDeleteTraveller = async (id) => {
    await apiFetch(`/auth/travellers/${id}`, { method: 'DELETE' });
    await refreshUser();
  };

  const handleVerifyEmail = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token: verifyToken }) });
      await refreshUser();
      setVerifyToken('');
      showToast('Email verified successfully!');
    } catch (err) {
      showToast(err.message, false);
    }
  };

  const handleResendVerification = async () => {
    try {
      const res = await apiFetch('/auth/resend-verification', { method: 'POST' });
      await loadAll();
      showToast(res.message);
    } catch (err) {
      showToast(err.message, false);
    }
  };

  const handleChangeEmail = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/auth/change-email', { method: 'POST', body: JSON.stringify(emailForm) });
      if (res.token) localStorage.setItem('tw_token', res.token);
      setEmailForm({ newEmail: '', currentPassword: '' });
      await refreshUser();
      await loadAll();
      showToast(res.message);
    } catch (err) {
      showToast(err.message, false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passForm.newPassword !== passForm.confirmPassword) {
      showToast('New passwords do not match.', false);
      return;
    }
    try {
      const res = await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: passForm.currentPassword, newPassword: passForm.newPassword }),
      });
      setPassForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast(res.message);
    } catch (err) {
      showToast(err.message, false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({
          name: profile.name,
          phone: profile.phone,
          city: profile.city,
          preferences: { ...(user.preferences || {}), currency: profile.currency },
        }),
      });
      await refreshUser();
      showToast('Profile & preferences saved!');
    } catch (err) {
      showToast(err.message, false);
    }
  };

  const visibleBookings = bookings.filter((b) => {
    if (bookingFilter === 'upcoming') return b.status !== 'cancelled' && b.status !== 'cancellation_requested';
    if (bookingFilter === 'cancelled') return b.status === 'cancelled' || b.status === 'cancellation_requested';
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const tabs = [
    { id: 'bookings', label: `Bookings (${bookings.length})`, icon: Calendar },
    { id: 'travellers', label: `Travellers (${user.savedTravellers?.length || 0})`, icon: UserPlus },
    { id: 'favourites', label: 'Saved & Favourites', icon: Heart },
    { id: 'notifications', label: `Alerts (${unreadCount})`, icon: Bell },
    { id: 'trips', label: `Trips (${savedTrips.length})`, icon: Sparkles },
    { id: 'groups', label: `Groups (${groups.length})`, icon: Users },
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-20">
      <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-skybrand-800 py-12 text-white">
        <div className="section-wrap">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl font-bold sm:text-4xl">Hello, {user.name}</h1>
              <p className="mt-1 flex items-center gap-2 text-sm text-skybrand-200">
                {user.email} &middot;
                {user.emailVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" /> Verified
                  </span>
                ) : (
                  <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                    Email Unverified
                  </span>
                )}
              </p>
            </div>
            {toast && (
              <div className={`rounded-full px-4 py-2 text-xs font-bold text-white shadow-soft ${toast.ok ? 'bg-emerald-500' : 'bg-rose-600'}`}>
                {toast.text}
              </div>
            )}
          </div>

          <div className="mt-6 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {tabs.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold ${
                    tab === t.id ? 'bg-white text-navy-900' : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="section-wrap mt-8">
        {tab === 'bookings' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {['all', 'upcoming', 'cancelled'].map((f) => (
                <button
                  key={f}
                  onClick={() => setBookingFilter(f)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold capitalize ${
                    bookingFilter === f ? 'bg-navy-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            {visibleBookings.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <p className="text-sm text-slate-600">No bookings match this filter.</p>
                <Link to="/live-search" className="btn-primary mt-4">Search Flights, Trains &amp; Hotels</Link>
              </div>
            ) : (
              visibleBookings.map((b) => (
                <div key={b._id} className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-soft sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-skybrand-700">{b.bookingRef}</span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-navy-800">
                        {b.bookingType}
                      </span>
                      <span className="rounded-full bg-skybrand-50 px-2.5 py-0.5 text-[11px] font-bold capitalize text-skybrand-700">
                        {b.status.replace(/_/g, ' ')}
                      </span>
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-amber-700">
                        Pay: {b.paymentStatus}
                      </span>
                    </div>
                    <h3 className="mt-1 font-extrabold text-navy-900">{b.packageName}</h3>
                    <p className="text-xs text-slate-500">
                      {b.destination} &middot; {formatDate(b.travelDate)} &middot; {b.travellers} travellers
                      {b.pnr ? ` • PNR: ${b.pnr}` : ''}
                      {b.providerBookingRef ? ` • Provider Ref: ${b.providerBookingRef}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <div className="text-xl font-extrabold text-navy-900">{formatINR(b.priceBreakdown?.totalINR)}</div>
                    <div className="flex gap-2">
                      <Link to={`/bookings/${b.bookingRef}/invoice`} className="btn-outline py-1.5 px-3 text-xs">
                        <FileText className="h-3.5 w-3.5" /> Invoice
                      </Link>
                      {b.status !== 'cancelled' && b.status !== 'cancellation_requested' && (
                        <button onClick={() => handleCancelBooking(b.bookingRef)} className="rounded-full border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50">
                          Cancel / Refund
                        </button>
                      )}
                      <Link to="/refunds" className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50">
                        Refunds
                      </Link>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'travellers' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form onSubmit={handleAddTraveller} className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-soft lg:col-span-5">
              <h2 className="text-lg font-extrabold text-navy-900">Add Saved Traveller</h2>
              <input required placeholder="Full Name (as per ID/Passport)" value={travellerForm.fullName} onChange={(e) => setTravellerForm({ ...travellerForm, fullName: e.target.value })} className="input-field" />
              <div className="grid grid-cols-2 gap-3">
                <input type="date" value={travellerForm.dateOfBirth} onChange={(e) => setTravellerForm({ ...travellerForm, dateOfBirth: e.target.value })} className="input-field" />
                <select value={travellerForm.gender} onChange={(e) => setTravellerForm({ ...travellerForm, gender: e.target.value })} className="input-field">
                  <option>Male</option><option>Female</option><option>Other</option>
                </select>
              </div>
              <input placeholder="Berth / Seat Preference (e.g., Lower Berth, Window)" value={travellerForm.berthPreference} onChange={(e) => setTravellerForm({ ...travellerForm, berthPreference: e.target.value })} className="input-field" />
              <button type="submit" className="btn-primary w-full">Save Traveller</button>
            </form>
            <div className="space-y-3 lg:col-span-7">
              {(user.savedTravellers || []).length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                  Save family members or frequent companions for faster booking.
                </div>
              ) : (
                user.savedTravellers.map((t) => (
                  <div key={t._id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div>
                      <div className="font-bold text-navy-900">{t.fullName}</div>
                      <div className="text-xs text-slate-500">{t.gender} {t.dateOfBirth && `• DOB: ${t.dateOfBirth}`} {t.berthPreference && `• ${t.berthPreference}`}</div>
                    </div>
                    <button onClick={() => handleDeleteTraveller(t._id)} className="text-rose-500 hover:bg-rose-50 rounded-full p-2"><Trash2 className="h-4 w-4" /></button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'favourites' && (
          <div className="space-y-8">
            <div>
              <h2 className="mb-4 text-lg font-extrabold text-navy-900">Saved Destinations</h2>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {(user.wishlist || []).map((d) => (
                  <div key={d._id} className="card-premium overflow-hidden">
                    <img src={d.image} alt={d.name} className="h-40 w-full object-cover" />
                    <div className="flex items-center justify-between p-4">
                      <div>
                        <Link to={`/destinations/${d.slug}`} className="font-extrabold text-navy-900 hover:text-skybrand-600">{d.name}</Link>
                        <div className="text-xs text-slate-500">{d.country}</div>
                      </div>
                      <button onClick={() => toggleWishlist(d._id)} className="rounded-full p-2 text-rose-500 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
                <h3 className="flex items-center gap-2 font-extrabold text-navy-900"><Building2 className="h-4 w-4 text-skybrand-600" /> Favourite Hotels</h3>
                <div className="mt-3 space-y-2 text-xs">
                  {(user.favouriteHotels || []).length === 0 ? <p className="text-slate-400">No favourite hotels saved yet.</p> : user.favouriteHotels.map((h) => (
                    <div key={h.hotelId} className="rounded-xl bg-slate-50 p-3"><strong>{h.name}</strong> &middot; {h.city} ({h.provider})</div>
                  ))}
                </div>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
                <h3 className="flex items-center gap-2 font-extrabold text-navy-900"><Plane className="h-4 w-4 text-skybrand-600" /> Favourite Flights</h3>
                <div className="mt-3 space-y-2 text-xs">
                  {(user.favouriteFlights || []).length === 0 ? <p className="text-slate-400">No favourite flights saved yet.</p> : user.favouriteFlights.map((f) => (
                    <div key={f.flightKey} className="rounded-xl bg-slate-50 p-3"><strong>{f.airline}</strong> &middot; {f.origin} &rarr; {f.destination}</div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'notifications' && (
          <div className="space-y-3">
            {notifications.length === 0 ? (
              <div className="rounded-3xl bg-white p-10 text-center text-sm text-slate-500">No notifications yet.</div>
            ) : (
              notifications.map((n) => (
                <div key={n._id} className={`rounded-2xl border p-4 text-xs shadow-sm ${n.read ? 'border-slate-200 bg-white' : 'border-skybrand-300 bg-skybrand-50'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-sm text-navy-900">{n.title}</strong>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-500">{n.deliveryStatus}</span>
                  </div>
                  <p className="mt-1 text-slate-600">{n.message}</p>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                    <span>{formatDate(n.createdAt)}</span>
                    {!n.read && (
                      <button
                        onClick={async () => {
                          await apiFetch(`/auth/notifications/${n._id}/read`, { method: 'PATCH' });
                          setNotifications((prev) => prev.map((x) => (x._id === n._id ? { ...x, read: true } : x)));
                        }}
                        className="font-bold text-skybrand-600 hover:underline"
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'trips' && (
          <div className="grid gap-5 md:grid-cols-2">
            {savedTrips.map((t) => (
              <div key={t._id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="badge-sky">{t.category} &middot; {t.budgetTier}</span>
                    <h3 className="mt-2 font-extrabold text-navy-900">{t.title}</h3>
                    <p className="text-xs text-slate-500">{t.origin} &rarr; {t.destination}</p>
                  </div>
                  <button onClick={async () => { await apiFetch(`/planner/saved/${t._id}`, { method: 'DELETE' }); setSavedTrips((p) => p.filter((x) => x._id !== t._id)); }} className="text-rose-500"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'groups' && (
          <div className="space-y-4">
            <Link to="/groups" className="btn-primary">Open Group Trip Manager</Link>
            {groups.map((g) => (
              <div key={g._id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft">
                <div className="font-extrabold text-navy-900">{g.title}</div>
                <div className="text-xs text-slate-500">{g.destination} &middot; Invite: <strong>{g.inviteCode}</strong></div>
              </div>
            ))}
          </div>
        )}

        {tab === 'profile' && (
          <div className="grid gap-6 lg:grid-cols-2">
            <form onSubmit={handleSaveProfile} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
              <h2 className="text-lg font-extrabold text-navy-900">Profile &amp; Preferences</h2>
              <input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className="input-field" placeholder="Full Name" />
              <input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="input-field" placeholder="Phone" />
              <input value={profile.city} onChange={(e) => setProfile({ ...profile, city: e.target.value })} className="input-field" placeholder="City" />
              <select value={profile.currency} onChange={(e) => setProfile({ ...profile, currency: e.target.value })} className="input-field">
                {['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD'].map((c) => <option key={c} value={c}>Preferred Currency: {c}</option>)}
              </select>
              <button type="submit" className="btn-primary">Save Changes</button>
            </form>

            {/* Change Email */}
            <form onSubmit={handleChangeEmail} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
              <div>
                <h2 className="text-lg font-extrabold text-navy-900">Change Email Address</h2>
                <p className="mt-1 text-xs text-slate-500">Current email: <strong>{user.email}</strong></p>
              </div>
              <input
                required
                type="email"
                value={emailForm.newEmail}
                onChange={(e) => setEmailForm({ ...emailForm, newEmail: e.target.value })}
                className="input-field"
                placeholder="New email address"
              />
              <input
                required
                type="password"
                value={emailForm.currentPassword}
                onChange={(e) => setEmailForm({ ...emailForm, currentPassword: e.target.value })}
                className="input-field"
                placeholder="Current password (required)"
              />
              <button type="submit" className="btn-navy">Update Email</button>
            </form>

            {/* Change Password */}
            <form onSubmit={handleChangePassword} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
              <h2 className="text-lg font-extrabold text-navy-900">Change Password</h2>
              <input
                required
                type="password"
                value={passForm.currentPassword}
                onChange={(e) => setPassForm({ ...passForm, currentPassword: e.target.value })}
                className="input-field"
                placeholder="Current password"
              />
              <input
                required
                type="password"
                value={passForm.newPassword}
                onChange={(e) => setPassForm({ ...passForm, newPassword: e.target.value })}
                className="input-field"
                placeholder="New password (min 6 chars)"
              />
              <input
                required
                type="password"
                value={passForm.confirmPassword}
                onChange={(e) => setPassForm({ ...passForm, confirmPassword: e.target.value })}
                className="input-field"
                placeholder="Confirm new password"
              />
              <button type="submit" className="btn-navy">Update Password</button>
            </form>

            {!user.emailVerified && (
              <form onSubmit={handleVerifyEmail} className="space-y-4 rounded-3xl border border-amber-200 bg-amber-50 p-6">
                <h2 className="text-lg font-extrabold text-navy-900">Verify Your Email</h2>
                <p className="text-xs text-amber-900">
                  Paste the verification token from your email or click below to send a fresh token to your{' '}
                  <strong>Alerts</strong> tab.
                </p>
                <input required value={verifyToken} onChange={(e) => setVerifyToken(e.target.value)} className="input-field" placeholder="Verification token" />
                <div className="flex flex-wrap gap-2">
                  <button type="submit" className="btn-navy">Verify Email</button>
                  <button type="button" onClick={handleResendVerification} className="btn-outline">
                    Send Token to Alerts
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
