import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, MessageSquare, Plus, ChevronRight, Send, Loader2, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../services/api';
import { useI18n } from '../context/I18nContext';

interface UserFeedbackHistoryProps {
  onBack: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  notifications: any[];
  onRefreshNotifications: () => void;
}

export const UserFeedbackHistory: React.FC<UserFeedbackHistoryProps> = ({
  onBack,
  onShowToast,
  notifications,
  onRefreshNotifications,
}) => {
  const { t, locale } = useI18n();
  const isBR = locale === 'pt-BR';

  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedFeedbackId, setSelectedFeedbackId] = useState<string | null>(null);
  const [feedbackDetails, setFeedbackDetails] = useState<any | null>(null);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);
  
  // New message state
  const [newMessage, setNewMessage] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);

  // New feedback modal state
  const [isNewFeedbackModalOpen, setIsNewFeedbackModalOpen] = useState(false);
  const [newFeedbackText, setNewFeedbackText] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch feedback history list
  const loadFeedbacks = async () => {
    setIsLoading(true);
    try {
      const data = await api.getFeedbacks();
      setFeedbacks(data || []);
    } catch (err: any) {
      console.error('Failed to load feedbacks:', err);
      onShowToast(isBR ? 'Falha ao carregar feedbacks.' : 'Failed to load feedbacks.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadFeedbacks();
  }, []);

  // Scroll to bottom on conversation load/update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [feedbackDetails?.messages]);

  // Load conversation details
  const openFeedback = async (id: string) => {
    setIsDetailsLoading(true);
    setSelectedFeedbackId(id);
    try {
      const details = await api.getFeedbackDetails(id);
      setFeedbackDetails(details);

      // Handle marking notifications as read
      const list = Array.isArray(notifications) ? notifications : [];
      const unreadNotifs = list.filter(
        (n) => n && n.feedbackId === id && !n.readAt
      );
      if (unreadNotifs.length > 0) {
        await Promise.all(
          unreadNotifs.map((n) => api.markNotificationRead(n.id).catch(() => false))
        );
        onRefreshNotifications();
      }

      // Mark feedback as read locally on the list to avoid jumpiness
      setFeedbacks(prev =>
        prev.map(f => (f.id === id ? { ...f, hasUnreadReply: false } : f))
      );
    } catch (err: any) {
      console.error('Failed to load feedback details:', err);
      onShowToast(isBR ? 'Falha ao carregar detalhes da conversa.' : 'Failed to load conversation details.', 'error');
      setSelectedFeedbackId(null);
    } finally {
      setIsDetailsLoading(false);
    }
  };

  // Send a message inside a conversation
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedFeedbackId || isSendingMessage) return;

    const text = newMessage.trim();
    setIsSendingMessage(true);
    try {
      const updatedDetails = await api.addFeedbackMessage(selectedFeedbackId, text);
      setFeedbackDetails(updatedDetails);
      setNewMessage('');

      // Refresh list to show correct latest message
      loadFeedbacks();
    } catch (err: any) {
      console.error('Failed to send message:', err);
      onShowToast(isBR ? 'Falha ao enviar mensagem.' : 'Failed to send message.', 'error');
    } finally {
      setIsSendingMessage(false);
    }
  };

  // Create a brand new feedback
  const handleCreateNewFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFeedbackText.trim() || isSubmittingFeedback) return;

    const text = newFeedbackText.trim();
    setIsSubmittingFeedback(true);
    try {
      await api.sendFeedback(text);
      onShowToast(isBR ? 'Feedback enviado com sucesso! Obrigado pelo apoio.' : 'Feedback sent successfully! Thank you for your support.', 'success');
      setNewFeedbackText('');
      setIsNewFeedbackModalOpen(false);
      
      // Refresh list
      loadFeedbacks();
    } catch (err: any) {
      console.error('Failed to submit feedback:', err);
      onShowToast(err.message || (isBR ? 'Falha ao enviar feedback.' : 'Failed to send feedback.'), 'error');
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const textMap: Record<string, string> = {
      open: isBR ? 'Aberto' : 'Open',
      in_progress: isBR ? 'Em andamento' : 'In progress',
      resolved: isBR ? 'FINALIZADO' : 'FINISHED',
    };
    const styleMap: Record<string, string> = {
      open: 'tucky-status-open bg-[#FFECCC] text-[#7A4B00] border-amber-400',
      in_progress: 'tucky-status-progress bg-[#D2E9FF] text-[#00428A] border-sky-400',
      resolved: 'tucky-status-resolved bg-[#D2F9E3] text-[#006020] border-emerald-400',
    };

    return (
      <span className={`tucky-status-badge px-2 py-0.5 rounded-lg border text-[10px] font-black uppercase tracking-wider ${styleMap[status] || styleMap.open}`}>
        {textMap[status] || status}
      </span>
    );
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#FAF6EE]">
      {/* Header */}
      <div className="flex items-center justify-between border-b-2.5 border-black bg-white px-5 py-4 shadow-[0_2px_0px_rgba(0,0,0,1)]">
        <button
          onClick={selectedFeedbackId ? () => { setSelectedFeedbackId(null); setFeedbackDetails(null); } : onBack}
          className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-black bg-[#FAF6EE] shadow-[2px_2px_0px_rgba(0,0,0,1)] hover:brightness-95 active:translate-x-[1px] active:translate-y-[1px] transition-all"
        >
          <ArrowLeft size={18} strokeWidth={2.5} className="text-black" />
        </button>

        <h1 className="text-base font-black tracking-tight text-neutral-900">
          {selectedFeedbackId 
            ? (isBR ? 'Conversa de Suporte' : 'Support Chat')
            : (isBR ? 'Suporte & Feedback' : 'Support & Feedback')}
        </h1>

        <div className="w-10 h-10" /> {/* Spacer */}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-5 pb-24">
        {!selectedFeedbackId ? (
          // FEEDBACKS LIST VIEW
          <div className="flex flex-col gap-4">
            {/* New Feedback Trigger button */}
            <button
              onClick={() => setIsNewFeedbackModalOpen(true)}
              className="tucky-feedback-new-btn w-full flex items-center justify-center gap-2 rounded-2xl border-2.5 border-black bg-[#CCFFD8] p-4 shadow-[4px_4px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-[#b0f5be] transition-all font-black text-sm text-black"
            >
              <Plus size={18} strokeWidth={2.5} />
              {isBR ? 'Enviar Novo Feedback' : 'Send New Feedback'}
            </button>

            <h2 className="text-xs font-black text-neutral-500 uppercase tracking-wider mt-2 mb-1">
              {isBR ? 'Seus Tickets de Suporte' : 'Your Support Tickets'}
            </h2>

            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-12 gap-2">
                <Loader2 size={32} className="animate-spin text-black" />
                <span className="text-xs font-black text-neutral-500">
                  {isBR ? 'Carregando histórico...' : 'Loading history...'}
                </span>
              </div>
            ) : feedbacks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center border-2 border-dashed border-black/20 rounded-2xl p-6 bg-white/50">
                <MessageSquare size={36} className="text-neutral-400 mb-2.5" />
                <p className="text-sm font-black text-neutral-700">
                  {isBR ? 'Nenhum feedback enviado ainda' : 'No feedback sent yet'}
                </p>
                <p className="text-xs text-neutral-500 mt-1">
                  {isBR 
                    ? 'Use o botão acima para enviar suas sugestões ou relatar problemas.'
                    : 'Use the button above to send suggestions or report issues.'}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {feedbacks.map((fb) => (
                  <button
                    key={fb.id}
                    onClick={() => openFeedback(fb.id)}
                    className="flex flex-col text-left w-full rounded-2xl border-2.5 border-black bg-white p-4 shadow-[3px_3px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-neutral-50 transition-all gap-2 relative overflow-hidden"
                  >
                    {fb.hasUnreadReply && (
                      <div className="absolute top-0 right-0 bg-[#FF6B6B] text-white text-[9px] font-black px-2 py-0.5 border-b-2 border-l-2 border-black rounded-bl-xl uppercase tracking-wider shadow-[0_1px_0px_rgba(0,0,0,1)]">
                        {isBR ? 'Nova Resposta!' : 'New Reply!'}
                      </div>
                    )}

                    <div className="flex items-center justify-between mt-1">
                      <div className="flex items-center gap-2">
                        {getStatusBadge(fb.status)}
                      </div>
                      <span className="text-[10px] font-bold text-neutral-500">
                        {new Date(fb.createdAt).toLocaleDateString(isBR ? 'pt-BR' : 'en-US', {
                          day: '2-digit',
                          month: 'short',
                        })}
                      </span>
                    </div>

                    <p className="text-xs font-bold text-neutral-900 line-clamp-2 mt-1">
                      {fb.lastMessage || (isBR ? '(Mensagem vazia)' : '(Empty message)')}
                    </p>

                    <div className="flex items-center justify-between border-t border-dashed border-neutral-200 pt-2 mt-1">
                      <span className="text-[10px] font-bold text-neutral-400">
                        {/* ID hidden */}
                      </span>
                      <span className="text-[10px] font-black text-neutral-700 flex items-center gap-0.5">
                        {isBR ? 'Ver conversa' : 'View chat'}
                        <ChevronRight size={12} strokeWidth={2.5} />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          // CONVERSATION VIEW (CHAT)
          <div className="flex flex-col h-full gap-4">
            {isDetailsLoading || !feedbackDetails ? (
              <div className="flex flex-col items-center justify-center py-12 gap-2">
                <Loader2 size={32} className="animate-spin text-black" />
                <span className="text-xs font-black text-neutral-500">
                  {isBR ? 'Carregando conversa...' : 'Loading conversation...'}
                </span>
              </div>
            ) : (
              <div className="flex flex-col h-full gap-4">
                {/* Topic Info Header Card */}
                <div className="rounded-xl border-2 border-black bg-white p-3 shadow-[2.5px_2.5px_0px_rgba(0,0,0,1)] flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-black text-neutral-400 uppercase tracking-wider block">{isBR ? 'Status' : 'Status'}</span>
                    {getStatusBadge(feedbackDetails.status)}
                  </div>
                </div>

                {/* Messages Container */}
                <div className="flex flex-col gap-3 min-h-[250px] max-h-[50vh] overflow-y-auto border-2 border-black rounded-2xl bg-white p-4 shadow-[3.5px_3.5px_0px_rgba(0,0,0,1)]">
                  {feedbackDetails.messages?.map((msg: any) => {
                    const isAdmin = msg.senderType === 'admin';
                    return (
                      <div
                        key={msg.id}
                        className={`max-w-[85%] rounded-2xl border-2 border-black p-3.5 shadow-[2px_2px_0px_rgba(0,0,0,1)] ${
                          isAdmin
                            ? 'tucky-chat-admin self-start bg-[#FFECCC]' // Soft Pastel yellow for admin
                            : 'tucky-chat-user self-end bg-[#CCFFD8]' // Soft Pastel mint/green for user
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-1 justify-between">
                          <span className="text-[9px] font-black uppercase tracking-wider text-black/55">
                            {isAdmin ? (isBR ? 'Tucky Team' : 'Tucky Team') : (isBR ? 'Você' : 'You')}
                          </span>
                          <span className="text-[8px] font-semibold text-black/45">
                            {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-black whitespace-pre-wrap leading-relaxed">
                          {msg.message}
                        </p>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* Send Reply Form */}
                <form onSubmit={handleSendMessage} className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder={isBR ? 'Digite sua mensagem...' : 'Type your message...'}
                    disabled={isSendingMessage}
                    className="flex-1 rounded-xl border-2 border-black bg-white p-3 text-xs font-bold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-black shadow-[2.5px_2.5px_0px_rgba(0,0,0,1)] disabled:bg-neutral-100"
                  />
                  <button
                    type="submit"
                    disabled={isSendingMessage || !newMessage.trim()}
                    className="h-11 w-11 rounded-xl border-2 border-black bg-[#FDC835] hover:brightness-95 active:translate-x-[1px] active:translate-y-[1px] transition-all flex items-center justify-center shadow-[2.5px_2.5px_0px_rgba(0,0,0,1)] disabled:opacity-50"
                  >
                    {isSendingMessage ? (
                      <Loader2 size={16} className="animate-spin text-black" />
                    ) : (
                      <Send size={16} className="text-black" />
                    )}
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>

      {/* NEW FEEDBACK MODAL */}
      {isNewFeedbackModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl border-3 border-black bg-white p-5 shadow-[6px_6px_0px_#000000]">
            <h3 className="text-base font-black text-neutral-900 mb-2">
              {isBR ? 'Enviar Novo Feedback' : 'Send New Feedback'}
            </h3>
            <p className="text-xs text-neutral-600 mb-3">
              {isBR
                ? 'Ajude-nos a tornar o Tucky ainda melhor! Conte-nos o que você achou ou o que podemos adicionar:'
                : 'Help us make Tucky even better! Tell us what you love or what we should add:'}
            </p>
            <textarea
              rows={4}
              value={newFeedbackText}
              onChange={(e) => setNewFeedbackText(e.target.value)}
              placeholder={isBR ? 'ex: Adoraria uma sugestão automática de tags...' : 'e.g. I would love an automatic tag suggestion...'}
              className="w-full rounded-xl border-2 border-black p-3 text-xs font-bold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-black mb-3"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { setIsNewFeedbackModalOpen(false); setNewFeedbackText(''); }}
                className="flex-1 rounded-xl border-2 border-black py-2.5 text-xs font-bold text-neutral-700"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={handleCreateNewFeedback}
                disabled={isSubmittingFeedback || !newFeedbackText.trim()}
                className="flex-1 rounded-xl border-2 border-black bg-[#FDC835] py-2.5 text-xs font-black text-black shadow-[2px_2px_0px_#000000] disabled:opacity-50"
              >
                {isSubmittingFeedback ? (
                  <Loader2 size={16} className="animate-spin inline mr-1" />
                ) : null}
                {isBR ? 'Enviar' : 'Send'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
