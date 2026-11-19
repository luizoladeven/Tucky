import React, { useState } from 'react';
import { AlertTriangle, ShieldAlert, CheckCircle2, Loader2, X } from 'lucide-react';

export interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description?: string;
  message?: string;
  warningNote?: string;
  confirmLabel?: string;
  confirmText?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'primary';
  isDestructive?: boolean;
  requiresReason?: boolean;
  isLoading?: boolean;
  onConfirm: (reason?: string) => void;
  onClose: () => void;
  children?: React.ReactNode;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  description,
  message,
  warningNote,
  confirmLabel,
  confirmText,
  cancelLabel = 'Cancelar',
  variant = 'primary',
  isDestructive = false,
  requiresReason = false,
  isLoading = false,
  onConfirm,
  onClose,
  children,
}) => {
  const [reason, setReason] = useState('');
  if (!isOpen) return null;

  const actualDescription = description || message || '';
  const actualConfirmLabel = confirmLabel || confirmText || 'Confirmar';
  const actualVariant = variant === 'primary' && isDestructive ? 'danger' : variant;

  const handleConfirm = () => {
    onConfirm(reason.trim() || undefined);
  };

  const getVariantStyles = () => {
    switch (actualVariant) {
      case 'danger':
        return {
          iconBg: 'bg-rose-100 text-rose-600',
          btnBg: 'bg-rose-600 hover:bg-rose-700 text-white',
          border: 'border-rose-600',
        };
      case 'warning':
        return {
          iconBg: 'bg-amber-100 text-amber-700',
          btnBg: 'bg-[#FFE600] hover:bg-[#FDD835] text-black',
          border: 'border-black',
        };
      case 'primary':
      default:
        return {
          iconBg: 'bg-neutral-100 text-neutral-800',
          btnBg: 'tucky-admin-dark-btn bg-neutral-900 hover:bg-black text-white',
          border: 'border-black',
        };
    }
  };

  const styles = getVariantStyles();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-md rounded-3xl border-3 border-black bg-white p-6 shadow-[6px_6px_0px_#000000] relative">
        <button
          onClick={onClose}
          disabled={isLoading}
          className="absolute top-4 right-4 h-8 w-8 flex items-center justify-center rounded-xl border border-neutral-300 hover:bg-neutral-100 text-neutral-600 cursor-pointer transition-colors"
        >
          <X size={16} />
        </button>
        <div className="flex items-start gap-4 mb-4">
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-black ${styles.iconBg} shadow-[2px_2px_0px_#000000]`}>
            {actualVariant === 'danger' ? (
              <ShieldAlert size={24} />
            ) : actualVariant === 'warning' ? (
              <AlertTriangle size={24} />
            ) : (
              <CheckCircle2 size={24} />
            )}
          </div>
          <div>
            <h3 className="text-base font-black text-neutral-900 leading-tight">{title}</h3>
            {actualDescription && (
              <p className="text-xs text-neutral-600 font-medium mt-1 leading-relaxed">{actualDescription}</p>
            )}
          </div>
        </div>

        {children && <div className="mb-4">{children}</div>}

        {warningNote && (
          <div className="mb-4 rounded-xl border-2 border-amber-500 bg-amber-50 p-3 text-xs font-semibold text-amber-900 flex items-start gap-2">
            <AlertTriangle size={16} className="shrink-0 text-amber-600 mt-0.5" />
            <span>{warningNote}</span>
          </div>
        )}

        {requiresReason && (
          <div className="mb-4">
            <label className="block text-xs font-bold text-neutral-800 mb-1">
              Justificativa administrativa (para auditoria):
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ex: Violação das diretrizes da comunidade ou solicitação do suporte"
              rows={2}
              className="w-full rounded-xl border-2 border-black p-2.5 text-xs text-neutral-900 focus:outline-none focus:ring-2 focus:ring-black"
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="rounded-xl border-2 border-black bg-white px-4 py-2.5 text-xs font-bold text-neutral-800 shadow-[2px_2px_0px_#000000] hover:bg-neutral-50 active:translate-x-[1px] active:translate-y-[1px] cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isLoading || (requiresReason && !reason.trim())}
            className={`flex items-center gap-2 rounded-xl border-2 border-black ${styles.btnBg} px-4 py-2.5 text-xs font-black shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {isLoading && <Loader2 size={14} className="animate-spin" />}
            {actualConfirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
