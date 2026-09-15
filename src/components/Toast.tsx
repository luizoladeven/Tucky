import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type?: 'success' | 'error' | 'info';
  message: string;
}

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastProps> = ({ toasts, onDismiss }) => {
  return (
    <div className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2 pointer-events-none w-full max-w-xs px-4">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border-2 border-black bg-white px-4 py-2.5 text-xs font-bold text-neutral-900 shadow-[3px_3px_0px_#000000]"
          >
            {toast.type === 'error' ? (
              <AlertCircle className="text-rose-500 shrink-0" size={16} strokeWidth={2.5} />
            ) : toast.type === 'info' ? (
              <Info className="text-blue-500 shrink-0" size={16} strokeWidth={2.5} />
            ) : (
              <CheckCircle2 className="text-emerald-500 shrink-0" size={16} strokeWidth={2.5} />
            )}
            <span>{toast.message}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
