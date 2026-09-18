import React from 'react';
import { Loader2 } from 'lucide-react';

interface AdminLoadingStateProps {
  message?: string;
}

export const AdminLoadingState: React.FC<AdminLoadingStateProps> = ({
  message = 'Carregando dados administrativos...',
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-black bg-[#FFE600] shadow-[3px_3px_0px_#000000] mb-4">
        <Loader2 className="animate-spin text-black" size={26} />
      </div>
      <p className="text-sm font-bold text-neutral-800">{message}</p>
      <span className="text-xs text-neutral-500 mt-1 font-medium">Consultando registros reais do banco...</span>
    </div>
  );
};
