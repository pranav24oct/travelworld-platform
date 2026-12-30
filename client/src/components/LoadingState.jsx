import React from 'react';
import { Compass, AlertCircle } from 'lucide-react';

export function LoadingState({ label = 'Loading curated journeys...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="relative mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-skybrand-50 text-skybrand-600 shadow-soft">
        <Compass className="h-7 w-7 animate-spin" style={{ animationDuration: '3s' }} />
      </div>
      <p className="text-sm font-medium text-slate-600">{label}</p>
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-rose-200 bg-rose-50 px-6 py-10 text-center">
      <AlertCircle className="mb-3 h-8 w-8 text-rose-500" />
      <p className="max-w-md text-sm font-medium text-rose-800">{message || 'Something went wrong.'}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn-outline mt-4">
          Try Again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title = 'No matches found', subtitle = 'Try adjusting your filters or search terms.', action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <Compass className="mb-3 h-9 w-9 text-skybrand-400" />
      <h3 className="text-lg font-bold text-navy-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-500">{subtitle}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
