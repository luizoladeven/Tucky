import React from 'react';
import { Inbox } from 'lucide-react';

interface AdminEmptyStateProps {
  title?: string;
  message?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: any;
}

export const AdminEmptyState: React.FC<AdminEmptyStateProps> = ({
  title = 'Nenhum registro encontrado',
  message,
  description,
  actionLabel,
  onAction,
  icon: IconComponent = Inbox,
}) => {
  const displayText = description || message || 'Não há itens que correspondam aos filtros ou aos critérios selecionados.';
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-dashed border-neutral-400 bg-neutral-100 text-neutral-500 mb-3">
        <IconComponent size={24} />
      </div>
      <h4 className="text-sm font-bold text-neutral-800">{title}</h4>
      <p className="text-xs text-neutral-500 mt-1 max-w-sm font-medium leading-relaxed">{displayText}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-4 rounded-xl border-2 border-black bg-white px-3.5 py-1.5 text-xs font-bold text-black shadow-[2px_2px_0px_#000000] hover:bg-neutral-50 active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
