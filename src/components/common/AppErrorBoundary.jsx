import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error('Quick-Fix page render failed:', error);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <main className="grid min-h-screen place-items-center bg-[#F8FAFC] p-6 text-center">
        <div className="max-w-md w-full space-y-4 rounded-2xl border border-red-200 bg-white p-7 shadow-lg">
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-[#DC2626] flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-extrabold text-[#0F172A]">Something interrupted this page</h1>
          <p className="text-sm text-[#64748B]">
            This view encountered an unexpected render issue. You can reload or return to service discovery.
          </p>
          {import.meta.env.DEV && (
            <p className="break-words rounded-xl bg-slate-50 border border-slate-200 p-3 text-left text-xs font-mono text-[#64748B]">
              {this.state.error?.message || 'Unknown page error'}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <a
              href="/"
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-[#0F172A] hover:bg-slate-50 transition"
            >
              Return Home
            </a>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1D4ED8] transition"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reload Page
            </button>
          </div>
        </div>
      </main>
    );
  }
}
