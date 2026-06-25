'use client';

import { createContext, useContext, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Undo2 } from 'lucide-react';

type ToastType = 'success' | 'error';
interface Toast {
  id: number;
  message: string;
  type: ToastType;
  onUndo?: () => void;
}
interface ToastContextType {
  toast: (message: string, type?: ToastType, onUndo?: () => void) => void;
}

const ToastContext = createContext<ToastContextType>({ toast: () => {} });
export function useToast() { return useContext(ToastContext); }

let toastId = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((message: string, type: ToastType = 'success', onUndo?: () => void) => {
    const id = ++toastId;
    setToasts((prev) => [...prev, { id, message, type, onUndo }]);
    const duration = onUndo ? 4000 : 2500;
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), duration);
  }, []);

  const handleUndo = (t: Toast) => {
    t.onUndo?.();
    setToasts((prev) => prev.filter((x) => x.id !== t.id));
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-[82px] left-0 right-0 z-[200] flex flex-col items-center gap-2 pointer-events-none px-4">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: -20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className={`pointer-events-auto flex items-center gap-2 px-4 py-2.5 rounded-full shadow-elevated border backdrop-blur-xl ${
                t.type === 'success' ? 'bg-emerald-50/90 dark:bg-emerald-950/90 border-emerald-200/50 dark:border-emerald-800/50' :
                'bg-red-50/90 dark:bg-red-950/90 border-red-200/50 dark:border-red-800/50'
              }`}
            >
              {t.type === 'success' ? <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" /> : <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />}
              <span className="text-[12px] font-semibold text-foreground">{t.message}</span>
              {t.onUndo && (
                <button
                  onClick={() => handleUndo(t)}
                  className="ml-1 flex items-center gap-1 px-2.5 py-1 rounded-full bg-foreground/10 hover:bg-foreground/15 active:scale-95 transition-all"
                >
                  <Undo2 className="h-3 w-3 text-primary" />
                  <span className="text-[10px] font-bold text-primary">Undo</span>
                </button>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
