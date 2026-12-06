import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

const NotificationContext = createContext(null);

const TOAST_STYLES = {
  success: {
    container: 'bg-[#14213D] text-white border-[#16A34A]/40',
    iconWrap: 'bg-[#16A34A]/20 text-[#4ADE80]',
    Icon: CheckCircle2,
  },
  error: {
    container: 'bg-[#DC2626] text-white border-red-400/40',
    iconWrap: 'bg-white/15 text-white',
    Icon: XCircle,
  },
  warning: {
    container: 'bg-[#14213D] text-white border-[#F59E0B]/50',
    iconWrap: 'bg-[#F59E0B]/20 text-[#F59E0B]',
    Icon: AlertTriangle,
  },
  info: {
    container: 'bg-[#14213D] text-white border-[#2563EB]/40',
    iconWrap: 'bg-[#2563EB]/25 text-blue-300',
    Icon: Info,
  },
};

export const NotificationProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  return (
    <NotificationContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2.5 max-w-sm w-[calc(100%-2rem)] sm:w-full pointer-events-none">
        {toasts.map((toast) => {
          const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
          const Icon = style.Icon;
          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border text-xs sm:text-sm font-semibold animate-slide-up backdrop-blur-md ${style.container}`}
            >
              <span className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${style.iconWrap}`}>
                <Icon className="w-4 h-4" />
              </span>
              <span className="flex-1 leading-snug">{toast.message}</span>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="p-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) throw new Error('useNotification must be used within a NotificationProvider');
  return context;
};
