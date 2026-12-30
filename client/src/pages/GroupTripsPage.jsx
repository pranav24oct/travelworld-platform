import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Plus, Copy, CheckCircle2, Wallet, Calendar, UserPlus } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { formatINR } from '../utils/format';
import { useAuth } from '../context/AuthContext';

export default function GroupTripsPage() {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [inviteCodeJoin, setInviteCodeJoin] = useState('');
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState('');
  const [newGroup, setNewGroup] = useState({ title: '', destination: '', startDate: '2027-04-12', endDate: '2027-04-16', budgetPerPersonINR: 22000 });
  const [newParticipant, setNewParticipant] = useState({ name: '', email: '' });
  const [newExpense, setNewExpense] = useState({ title: '', category: 'Stay', amountINR: '', paidBy: '' });
  const [newItin, setNewItin] = useState({ day: 1, title: '', activity: '', costINR: '' });

  const loadGroups = async () => {
    if (!user) return;
    const res = await apiFetch('/groups');
    setGroups(res.groups || []);
    if (!activeId && res.groups?.[0]) setActiveId(res.groups[0]._id);
  };

  useEffect(() => {
    loadGroups();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 pt-24 pb-20">
        <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-elevated">
          <Users className="mx-auto h-10 w-10 text-skybrand-500" />
          <h1 className="mt-4 font-display text-3xl font-bold text-navy-900">Group Trip Manager</h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in to create group trips, invite friends &amp; family, share itineraries, track RSVPs, and split shared
            expenses automatically.
          </p>
          <Link to="/login?next=/groups" className="btn-primary mt-6 w-full">Sign In to Continue</Link>
        </div>
      </div>
    );
  }

  const active = groups.find((g) => g._id === activeId);

  const createGroup = async (e) => {
    e.preventDefault();
    const res = await apiFetch('/groups', { method: 'POST', body: JSON.stringify(newGroup) });
    setGroups((prev) => [res.group, ...prev]);
    setActiveId(res.group._id);
    setNewGroup({ title: '', destination: '', startDate: '2027-04-12', endDate: '2027-04-16', budgetPerPersonINR: 22000 });
    setMsg(`Group created! Share invite code: ${res.group.inviteCode}`);
  };

  const joinGroup = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      const res = await apiFetch('/groups/join', { method: 'POST', body: JSON.stringify({ inviteCode: inviteCodeJoin }) });
      setInviteCodeJoin('');
      await loadGroups();
      setActiveId(res.group._id);
      setMsg(`Joined ${res.group.title}!`);
    } catch (err) {
      setMsg(err.message);
    }
  };

  const updateActive = (updated) => {
    setGroups((prev) => prev.map((g) => (g._id === updated._id ? updated : g)));
  };

  const addParticipant = async (e) => {
    e.preventDefault();
    const res = await apiFetch(`/groups/${active._id}/participants`, { method: 'POST', body: JSON.stringify(newParticipant) });
    updateActive(res.group);
    setNewParticipant({ name: '', email: '' });
  };

  const updateRsvp = async (email, status) => {
    const res = await apiFetch(`/groups/${active._id}/rsvp`, { method: 'PATCH', body: JSON.stringify({ email, status }) });
    updateActive(res.group);
  };

  const addExpense = async (e) => {
    e.preventDefault();
    const res = await apiFetch(`/groups/${active._id}/expenses`, { method: 'POST', body: JSON.stringify(newExpense) });
    updateActive(res.group);
    setNewExpense({ title: '', category: 'Stay', amountINR: '', paidBy: user.name });
  };

  const addItin = async (e) => {
    e.preventDefault();
    const res = await apiFetch(`/groups/${active._id}/itinerary`, { method: 'POST', body: JSON.stringify(newItin) });
    updateActive(res.group);
    setNewItin({ day: (active.itinerary?.length || 0) + 2, title: '', activity: '', costINR: '' });
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-20">
      <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-skybrand-800 py-12 text-white">
        <div className="section-wrap">
          <h1 className="font-display text-4xl font-bold sm:text-5xl">Group Trip Management</h1>
          <p className="mt-2 max-w-2xl text-sm text-skybrand-100/90">
            Organize travel with friends, family, or colleagues — invite by code, track confirmations, share
            itineraries, and split group expenses transparently.
          </p>
        </div>
      </div>

      <div className="section-wrap mt-8 grid gap-8 lg:grid-cols-12">
        {/* Left: Group list + create/join */}
        <div className="space-y-6 lg:col-span-4">
          <form onSubmit={createGroup} className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-soft">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-navy-900">
              <Plus className="h-4 w-4 text-skybrand-600" /> Create Group Trip
            </h2>
            <input required placeholder="Trip title (e.g., Goa Reunion)" value={newGroup.title} onChange={(e) => setNewGroup({ ...newGroup, title: e.target.value })} className="input-field py-2.5" />
            <input required placeholder="Destination" value={newGroup.destination} onChange={(e) => setNewGroup({ ...newGroup, destination: e.target.value })} className="input-field py-2.5" />
            <div className="grid grid-cols-2 gap-2">
              <input required type="date" value={newGroup.startDate} onChange={(e) => setNewGroup({ ...newGroup, startDate: e.target.value })} className="input-field py-2 text-xs" />
              <input required type="date" value={newGroup.endDate} onChange={(e) => setNewGroup({ ...newGroup, endDate: e.target.value })} className="input-field py-2 text-xs" />
            </div>
            <input type="number" placeholder="Budget / person" value={newGroup.budgetPerPersonINR} onChange={(e) => setNewGroup({ ...newGroup, budgetPerPersonINR: Number(e.target.value) })} className="input-field py-2.5" />
            <button type="submit" className="btn-primary w-full py-2.5">Create Trip</button>
          </form>

          <form onSubmit={joinGroup} className="flex gap-2 rounded-3xl border border-slate-200 bg-white p-4 shadow-soft">
            <input required placeholder="Join via Invite Code" value={inviteCodeJoin} onChange={(e) => setInviteCodeJoin(e.target.value)} className="input-field py-2 text-xs uppercase" />
            <button type="submit" className="btn-navy shrink-0 py-2 text-xs">Join</button>
          </form>

          {msg && <p className="rounded-xl bg-skybrand-50 p-3 text-xs font-semibold text-skybrand-900">{msg}</p>}

          <div className="space-y-2.5">
            {groups.map((g) => (
              <button
                key={g._id}
                onClick={() => setActiveId(g._id)}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  activeId === g._id ? 'border-skybrand-500 bg-skybrand-50 shadow-soft' : 'border-slate-200 bg-white hover:border-skybrand-200'
                }`}
              >
                <div className="font-extrabold text-navy-900">{g.title}</div>
                <div className="text-xs text-slate-500">{g.destination} &middot; {g.participants?.length || 1} members</div>
                <div className="mt-1 text-[11px] font-bold text-skybrand-700">Code: {g.inviteCode}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Active Group Details */}
        <div className="lg:col-span-8">
          {!active ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-14 text-center">
              <Users className="mx-auto h-10 w-10 text-skybrand-400" />
              <h3 className="mt-3 text-lg font-bold text-navy-900">Create or select a group trip</h3>
              <p className="mt-1 text-sm text-slate-500">Invite participants, share itinerary items, and split expenses effortlessly.</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="rounded-3xl bg-gradient-to-br from-navy-900 to-skybrand-700 p-6 text-white shadow-elevated">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold">{active.bookingStatus}</span>
                    <h2 className="mt-2 font-display text-3xl font-bold">{active.title}</h2>
                    <p className="text-sm text-skybrand-100">{active.destination} &middot; {active.startDate} to {active.endDate}</p>
                  </div>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(active.inviteCode);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1800);
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-xs font-bold text-white hover:bg-white hover:text-navy-900"
                  >
                    {copied ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    Invite: {active.inviteCode}
                  </button>
                </div>
                <div className="mt-5 grid grid-cols-3 gap-4 border-t border-white/15 pt-4 text-xs">
                  <div><span className="text-skybrand-200">Total Expenses</span><div className="text-xl font-extrabold">{formatINR(active.summary?.totalExpensesINR)}</div></div>
                  <div><span className="text-skybrand-200">Share / Person</span><div className="text-xl font-extrabold">{formatINR(active.summary?.perPersonShareINR)}</div></div>
                  <div><span className="text-skybrand-200">Confirmed</span><div className="text-xl font-extrabold">{active.summary?.confirmedCount} / {active.participants?.length}</div></div>
                </div>
              </div>

              {/* Participants */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
                <h3 className="flex items-center gap-2 text-lg font-extrabold text-navy-900">
                  <UserPlus className="h-5 w-5 text-skybrand-600" /> Participants &amp; Balances
                </h3>
                <div className="mt-4 space-y-2">
                  {(active.summary?.balances || []).map((b) => (
                    <div key={b.email} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50 p-3 text-xs">
                      <div>
                        <strong className="text-navy-900">{b.name}</strong> <span className="text-slate-500">({b.email})</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-600">Paid: <strong>{formatINR(b.paidINR)}</strong></span>
                        <span className={`font-bold ${b.netINR >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {b.netINR >= 0 ? `Gets ${formatINR(b.netINR)}` : `Owes ${formatINR(Math.abs(b.netINR))}`}
                        </span>
                        <select
                          value={b.status}
                          onChange={(e) => updateRsvp(b.email, e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-bold"
                        >
                          <option value="invited">Invited</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="declined">Declined</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
                <form onSubmit={addParticipant} className="mt-4 grid gap-2 sm:grid-cols-3">
                  <input required placeholder="Friend name" value={newParticipant.name} onChange={(e) => setNewParticipant({ ...newParticipant, name: e.target.value })} className="input-field py-2 text-xs" />
                  <input required type="email" placeholder="Friend email" value={newParticipant.email} onChange={(e) => setNewParticipant({ ...newParticipant, email: e.target.value })} className="input-field py-2 text-xs" />
                  <button type="submit" className="btn-outline py-2 text-xs">Invite Member</button>
                </form>
              </div>

              {/* Expenses */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
                <h3 className="flex items-center gap-2 text-lg font-extrabold text-navy-900">
                  <Wallet className="h-5 w-5 text-skybrand-600" /> Shared Expenses
                </h3>
                <div className="mt-3 space-y-2">
                  {(active.expenses || []).map((ex, i) => (
                    <div key={i} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-2.5 text-xs">
                      <div><strong className="text-navy-900">{ex.title}</strong> &middot; <span className="text-slate-500">Paid by {ex.paidBy} ({ex.category})</span></div>
                      <strong className="text-skybrand-700">{formatINR(ex.amountINR)}</strong>
                    </div>
                  ))}
                </div>
                <form onSubmit={addExpense} className="mt-4 grid gap-2 sm:grid-cols-4">
                  <input required placeholder="Expense (e.g., Hotel)" value={newExpense.title} onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })} className="input-field py-2 text-xs" />
                  <input required type="number" min={1} placeholder="Amount INR" value={newExpense.amountINR} onChange={(e) => setNewExpense({ ...newExpense, amountINR: e.target.value })} className="input-field py-2 text-xs" />
                  <input required placeholder="Paid by (name)" value={newExpense.paidBy} onChange={(e) => setNewExpense({ ...newExpense, paidBy: e.target.value })} className="input-field py-2 text-xs" />
                  <button type="submit" className="btn-primary py-2 text-xs">Add Expense</button>
                </form>
              </div>

              {/* Shared Itinerary */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
                <h3 className="flex items-center gap-2 text-lg font-extrabold text-navy-900">
                  <Calendar className="h-5 w-5 text-skybrand-600" /> Shared Itinerary
                </h3>
                <div className="mt-3 space-y-2">
                  {(active.itinerary || []).map((it, i) => (
                    <div key={i} className="rounded-2xl bg-slate-50 p-3 text-xs">
                      <strong className="text-navy-900">Day {it.day}: {it.title}</strong>
                      <p className="text-slate-600">{it.activity}</p>
                    </div>
                  ))}
                </div>
                <form onSubmit={addItin} className="mt-4 grid gap-2 sm:grid-cols-4">
                  <input type="number" min={1} placeholder="Day" value={newItin.day} onChange={(e) => setNewItin({ ...newItin, day: e.target.value })} className="input-field py-2 text-xs" />
                  <input required placeholder="Plan title" value={newItin.title} onChange={(e) => setNewItin({ ...newItin, title: e.target.value })} className="input-field py-2 text-xs" />
                  <input placeholder="Details" value={newItin.activity} onChange={(e) => setNewItin({ ...newItin, activity: e.target.value })} className="input-field py-2 text-xs" />
                  <button type="submit" className="btn-outline py-2 text-xs">Add Plan</button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
