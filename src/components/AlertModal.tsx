import React from 'react';
import { AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AlertModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  buttonText?: string;
  onClose: () => void;
}

export const AlertModal: React.FC<AlertModalProps> = ({
  isOpen,
  title,
  message,
  buttonText = 'OK',
  onClose,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/40 backdrop-blur-xs"
          />

          {/* Dialog Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 10 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="relative w-full max-w-sm rounded-3xl border-3 border-black bg-white p-6 text-center shadow-[6px_6px_0px_#000000]"
          >
            {/* Warning Icon Badge */}
            <div className="tucky-icon-chip tucky-icon-amber mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border-2 border-black bg-amber-100 text-amber-500 shadow-[2px_2px_0px_#000000]">
              <AlertCircle size={32} strokeWidth={2.5} />
            </div>

            {/* Title */}
            <h3 className="mb-2 text-xl font-black tracking-tight text-neutral-900">
              {title}
            </h3>

            {/* Message */}
            <p className="mb-6 text-sm font-medium text-neutral-600">
              {message}
            </p>

            {/* OK Button */}
            <button
              onClick={onClose}
              className="w-full rounded-2xl border-2 border-black bg-[#FDC835] py-3.5 text-base font-bold text-black shadow-[3px_3px_0px_#000000] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_#000000]"
            >
              {buttonText}
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
