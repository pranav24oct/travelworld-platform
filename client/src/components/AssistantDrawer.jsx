import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, X, Send, ArrowRight } from 'lucide-react';
import { apiFetch } from '../utils/api';

export default function AssistantDrawer() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: 'Hi! I am your TravelWorld Assistant. Ask me about destinations, best seasons, budget picks, or family/couple packages.',
      suggestions: [
        { label: 'Best time to travel?', to: '/best-time' },
        { label: 'Plan a Kashmir trip', to: '/planner?destination=kashmir' },
      ],
    },
  ]);

  const sendQuery = async (text) => {
    const query = (text ?? input).trim();
    if (!query || loading) return;
    setMessages((prev) => [...prev, { role: 'user', text: query }]);
    setInput('');
    setLoading(true);
    try {
      const data = await apiFetch('/search/assistant', {
        method: 'POST',
        body: JSON.stringify({ query }),
      });
      setMessages((prev) => [
        ...prev,
        { role: 'bot', text: data.reply, suggestions: data.suggestions || [] },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'bot', text: 'Sorry, I could not reach the travel database right now. Please try again.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 no-print">
      {open && (
        <div className="mb-3 flex h-[430px] w-[330px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-elevated">
          <div className="flex items-center justify-between bg-gradient-to-r from-navy-900 to-skybrand-700 px-4 py-3.5 text-white">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-skybrand-300" />
              <div>
                <p className="text-sm font-bold leading-tight">Travel Assistant</p>
                <p className="text-[10px] text-skybrand-100">Powered by TravelWorld live catalog</p>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="rounded-full p-1 hover:bg-white/15" aria-label="Close assistant">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3.5">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-navy-900 text-white'
                      : 'border border-slate-200 bg-white text-navy-900 shadow-sm'
                  }`}
                >
                  {m.text}
                </div>
                {m.suggestions?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.suggestions.map((s) => (
                      <Link
                        key={s.to}
                        to={s.to}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 rounded-full bg-skybrand-50 px-2.5 py-1 text-[11px] font-semibold text-skybrand-700 ring-1 ring-skybrand-200 hover:bg-skybrand-100"
                      >
                        {s.label}
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && <div className="text-xs font-medium text-slate-400">Checking destinations &amp; packages...</div>}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuery();
            }}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-2.5"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about Bali, budget, winter..."
              className="flex-1 rounded-full bg-slate-100 px-3.5 py-2 text-xs text-navy-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-skybrand-300"
            />
            <button
              type="submit"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-skybrand-500 text-white hover:bg-skybrand-600"
              aria-label="Send message"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="ml-auto flex items-center gap-2 rounded-full bg-gradient-to-r from-navy-900 to-skybrand-600 px-4 py-3 text-sm font-bold text-white shadow-elevated transition hover:scale-105"
      >
        <Sparkles className="h-4 w-4 text-skybrand-200" />
        <span>{open ? 'Hide' : 'Trip Assistant'}</span>
      </button>
    </div>
  );
}
