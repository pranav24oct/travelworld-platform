import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Globe2, ArrowRight, ShieldCheck, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../utils/api';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = searchParams.get('next') || '/dashboard';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      if (user.role === 'admin' && !searchParams.get('next')) {
        navigate('/admin');
      } else {
        navigate(next);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-skybrand-50 via-white to-sky-100 px-4 pt-24 pb-16">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-elevated">
        <div className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-skybrand-500 to-navy-900 text-white">
            <Globe2 className="h-6 w-6" />
          </span>
          <h1 className="mt-4 font-display text-3xl font-bold text-navy-900">Welcome Back</h1>
          <p className="mt-1 text-sm text-slate-500">Sign in to manage bookings, wishlists &amp; group trips.</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" placeholder="Email address" />
          <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-field" placeholder="Password" />
          {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
            {loading ? 'Signing in...' : 'Sign In'} <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-3 text-right">
          <Link to="/forgot-password" className="text-xs font-semibold text-skybrand-600 hover:underline">
            Forgot password?
          </Link>
        </div>

        <div className="mt-4 rounded-2xl bg-slate-50 p-3.5 text-[11px] text-slate-600">
          <div className="flex items-center gap-1.5 font-bold text-navy-900">
            <ShieldCheck className="h-3.5 w-3.5 text-skybrand-600" /> Demo Accounts (Local Seed)
          </div>
          <p className="mt-1">User: <code>traveler@travelworld.example</code> / <code>TravelUser@2026</code></p>
          <p>Admin: <code>admin@travelworld.example</code> / <code>AdminTravel@2026</code></p>
        </div>

        <p className="mt-5 text-center text-sm text-slate-500">
          New to TravelWorld? <Link to="/register" className="font-bold text-skybrand-600 hover:underline">Create an account</Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', city: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await register(form);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-skybrand-50 via-white to-sky-100 px-4 pt-24 pb-16">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-elevated">
        <div className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-skybrand-500 to-navy-900 text-white">
            <Globe2 className="h-6 w-6" />
          </span>
          <h1 className="mt-4 font-display text-3xl font-bold text-navy-900">Join TravelWorld</h1>
          <p className="mt-1 text-sm text-slate-500">Save travellers, bookings, wishlists &amp; itineraries.</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-3.5">
          <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
          <input required type="email" placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
            <input placeholder="Home City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-field" />
          </div>
          <input required type="password" placeholder="Password (min 6 chars)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-field" />
          {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
            {loading ? 'Creating account...' : 'Create Account'} <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-500">
          Already have an account? <Link to="/login" className="font-bold text-skybrand-600 hover:underline">Sign In</Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [step, setStep] = useState('request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const handleRequest = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const res = await apiFetch('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
      setMsg(res.message);
      setStep('reset');
    } catch (error) {
      setErr(error.message);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const res = await apiFetch('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, newPassword }) });
      setMsg(res.message);
    } catch (error) {
      setErr(error.message);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-skybrand-50 via-white to-sky-100 px-4 pt-24 pb-16">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-elevated">
        <KeyRound className="mx-auto h-10 w-10 text-skybrand-600" />
        <h1 className="mt-3 text-center font-display text-3xl font-bold text-navy-900">Reset Password</h1>
        <p className="mt-1 text-center text-xs text-slate-500">
          {step === 'request' ? 'Enter your email to generate a password reset token.' : 'Enter the reset token from your email/notification log.'}
        </p>

        {step === 'request' ? (
          <form onSubmit={handleRequest} className="mt-6 space-y-4">
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" placeholder="Account email" />
            {err && <p className="text-xs font-semibold text-rose-600">{err}</p>}
            {msg && <p className="text-xs font-semibold text-emerald-600">{msg}</p>}
            <button type="submit" className="btn-primary w-full">Send Reset Token</button>
            <button type="button" onClick={() => setStep('reset')} className="btn-outline w-full text-xs">I already have a token</button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="mt-6 space-y-4">
            <input required value={token} onChange={(e) => setToken(e.target.value)} className="input-field" placeholder="Reset token" />
            <input required type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="input-field" placeholder="New password (min 6 chars)" />
            {err && <p className="text-xs font-semibold text-rose-600">{err}</p>}
            {msg && <p className="text-xs font-semibold text-emerald-600">{msg}</p>}
            <button type="submit" className="btn-primary w-full">Update Password</button>
          </form>
        )}

        <p className="mt-5 text-center text-xs text-slate-500">
          <Link to="/login" className="font-bold text-skybrand-600 hover:underline">Back to Sign In</Link>
        </p>
      </div>
    </div>
  );
}
