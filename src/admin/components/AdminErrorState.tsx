import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface AdminErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export const AdminErrorState: React.FC<AdminErrorStateProps> = ({
  title = 'Erro ao carregar dados',
  message = 'Ocorreu uma falha na comunicação com as APIs administrativas.',
  onRetry,
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center max-w-md mx-auto">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-black bg-rose-100 text-rose-600 shadow-[3px_3px_0px_#000000] mb-4">
        <AlertTriangle size={28} />
      </div>
      <h3 className="text-base font-black text-neutral-900">{title}</h3>
      <p className="text-xs text-neutral-600 mt-1 mb-5 leading-relaxed font-medium">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-xl border-2 border-black bg-white px-4 py-2.5 text-xs font-bold text-black shadow-[2px_2px_0px_#000000] hover:bg-neutral-50 active:translate-x-[1px] active:translate-y-[1px] transition-all cursor-pointer"
        >
          <RefreshCw size={14} />
          Tentar novamente
        </button>
      )}
    </div>
  );
};
