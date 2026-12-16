import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Share2, Sparkles, ArrowRight, Info } from 'lucide-react';

export interface SimulatedShareInput {
  title: string;
  text: string;
  url: string;
}

interface ShareSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSimulateReceive: (payload: SimulatedShareInput) => void;
}

const EXAMPLE_PRESETS: { label: string; source: string; payload: SimulatedShareInput }[] = [
  {
    label: 'Exemplo: Reel com receita (Instagram)',
    source: 'Instagram',
    payload: {
      title: 'Receita de bolo de cenoura fofinho',
      text: 'Olha essa receita perfeita para o café da tarde! https://www.instagram.com/reel/C9xDemoReceita/?igsh=abc123 confira os ingredientes',
      url: '',
    },
  },
  {
    label: 'Exemplo: Vídeo com legenda (TikTok)',
    source: 'TikTok',
    payload: {
      title: 'Dicas de organização rápida',
      text: 'Compartilhado do TikTok — 3 truques para organizar a mesa https://www.tiktok.com/@exemplo/video/739000111222?_r=1 #organizacao',
      url: '',
    },
  },
  {
    label: 'Exemplo: Produto para comparar depois',
    source: 'Navegador',
    payload: {
      title: 'Luminária de mesa dobrável LED',
      text: 'Achei essa luminária com ótimo custo-benefício',
      url: 'https://www.amazon.com.br/dp/B0DEMO1234',
    },
  },
];

export const ShareSimulatorModal: React.FC<ShareSimulatorModalProps> = ({
  isOpen,
  onClose,
  onSimulateReceive,
}) => {
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !text.trim() && !url.trim()) return;
    onSimulateReceive({
      title: title.trim(),
      text: text.trim(),
      url: url.trim(),
    });
    setTitle('');
    setText('');
    setUrl('');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/50 backdrop-blur-xs"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 340 }}
            className="relative z-10 w-full max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border-3 border-black bg-white p-5 sm:p-6 shadow-[6px_6px_0px_#000000] select-none"
          >
            <div className="tucky-sheet-handle mx-auto mb-3.5 h-1.5 w-12 rounded-full bg-neutral-300 sm:hidden" />

            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-black bg-[#FFF3C4] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-black mb-1.5">
                  <Sparkles size={11} />
                  <span>Simulação para navegador / desktop</span>
                </div>
                <h2 className="text-lg font-black text-neutral-900 leading-tight">
                  Simular compartilhamento de outro app
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-black bg-white text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
                aria-label="Fechar"
              >
                <X size={18} strokeWidth={2.5} />
              </button>
            </div>

            <div className="mb-4 rounded-2xl border-2 border-black bg-[#FAF6EE] p-3 text-xs font-medium text-neutral-700 flex items-start gap-2.5">
              <Info size={16} className="shrink-0 mt-0.5 text-neutral-800" />
              <p className="leading-relaxed">
                No Android/Chrome com o PWA instalado, o Tucky recebe links reais pelo menu <strong>Compartilhar</strong> (<code className="font-mono text-[11px]">/share-target</code>). Aqui no navegador você pode testar exatamente o mesmo fluxo, inclusive textos misturados do Instagram e TikTok.
              </p>
            </div>

            {/* Exemplos prontos (rotulados como exemplo) */}
            <div className="mb-4">
              <div className="text-[11px] font-black uppercase tracking-wider text-neutral-600 mb-2">
                Testar com exemplo pronto
              </div>
              <div className="space-y-2">
                {EXAMPLE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      onSimulateReceive(preset.payload);
                      onClose();
                    }}
                    className="w-full min-h-[44px] flex items-center justify-between gap-2 rounded-2xl border-2 border-black bg-white px-3.5 py-2.5 text-left hover:bg-[#FAF6EE] shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] transition-all cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-black text-neutral-900 truncate">{preset.label}</div>
                      <div className="text-[11px] font-medium text-neutral-500 truncate">{preset.payload.text || preset.payload.url}</div>
                    </div>
                    <ArrowRight size={15} className="shrink-0 text-neutral-800" />
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-black/15 pt-4">
              <div className="text-[11px] font-black uppercase tracking-wider text-neutral-600 mb-2">
                Ou digite um texto compartilhado personalizado
              </div>
              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <label className="block mb-1 text-[11px] font-black text-neutral-700">
                    Texto compartilhado (pode misturar frase + link)
                  </label>
                  <textarea
                    rows={3}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Ex: Olha esse tutorial incrível https://www.instagram.com/reel/XYZ/ vale salvar!"
                    className="w-full rounded-2xl border-2 border-black bg-neutral-50 px-3 py-2 text-xs font-semibold text-neutral-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-black resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block mb-1 text-[11px] font-black text-neutral-700">
                      Título (opcional)
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Título enviado pelo app"
                      className="w-full rounded-xl border-2 border-black bg-white px-3 py-2 text-xs font-semibold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <div>
                    <label className="block mb-1 text-[11px] font-black text-neutral-700">
                      URL direta (opcional)
                    </label>
                    <input
                      type="text"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-xl border-2 border-black bg-white px-3 py-2 text-xs font-semibold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!text.trim() && !url.trim() && !title.trim()}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-2xl border-2.5 border-black bg-[#FDC835] py-3 text-xs font-black text-black shadow-[3px_3px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] disabled:opacity-50 cursor-pointer"
                >
                  <Share2 size={16} strokeWidth={2.5} />
                  <span>Abrir folha rápida com estes dados</span>
                </button>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
