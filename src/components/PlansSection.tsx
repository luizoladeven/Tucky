import React, { useMemo, useState } from 'react';
import { Calendar, Check, Clock, Heart, Sparkles, ChevronDown, ChevronUp, Bell } from 'lucide-react';
import { Collection, LinkItem, LinkStatus, LinkWhen } from '../types';
import {
  getIntentionOption,
  getLocalIsoDate,
  getPlanGroupForLink,
  getWhenLabel,
} from '../utils/shareUtils';

interface PlansSectionProps {
  links: LinkItem[];
  collections: Collection[];
  remindersEnabled: boolean;
  onMarkStatus: (link: LinkItem, status: LinkStatus) => Promise<void> | void;
  onPostpone: (link: LinkItem, nextWhen: LinkWhen, scheduledDate?: string) => Promise<void> | void;
  onOpenDetail: (link: LinkItem) => void;
  onEnableReminders?: () => void;
}

type PlanGroupKey = 'hoje' | 'fim_de_semana' | 'sem_pressa';

const GROUP_META: { key: PlanGroupKey; title: string; subtitle: string }[] = [
  { key: 'hoje', title: 'Hoje', subtitle: 'Coisas leves para aproveitar hoje' },
  { key: 'fim_de_semana', title: 'Fim de semana', subtitle: 'Para curtir com calma no fim de semana' },
  { key: 'sem_pressa', title: 'Sem pressa', subtitle: 'Ideias guardadas para quando der vontade' },
];

export const PlansSection: React.FC<PlansSectionProps> = ({
  links,
  collections,
  remindersEnabled,
  onMarkStatus,
  onPostpone,
  onOpenDetail,
  onEnableReminders,
}) => {
  const [postponingId, setPostponingId] = useState<string | null>(null);
  const [customDate, setCustomDate] = useState<string>(() => getLocalIsoDate());
  const [showAllSemPressa, setShowAllSemPressa] = useState(false);

  const grouped = useMemo(() => {
    const groups: Record<PlanGroupKey, LinkItem[]> = {
      hoje: [],
      fim_de_semana: [],
      sem_pressa: [],
    };

    for (const link of links) {
      if (link.deletedAt) continue;
      const group = getPlanGroupForLink(link);
      if (group) {
        groups[group].push(link);
      }
    }

    (Object.keys(groups) as PlanGroupKey[]).forEach((key) => {
      groups[key].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    });

    return groups;
  }, [links]);

  const totalPendingPlans =
    grouped.hoje.length + grouped.fim_de_semana.length + grouped.sem_pressa.length;

  const urgentInvitationCount = grouped.hoje.length + grouped.fim_de_semana.length;

  if (totalPendingPlans === 0) {
    return null;
  }

  const getCollectionName = (colId: string) =>
    collections.find((c) => c.id === colId)?.name || 'Coleção';

  const invitationText =
    grouped.hoje.length > 0 && grouped.fim_de_semana.length > 0
      ? `Você separou ${grouped.hoje.length} ${grouped.hoje.length === 1 ? 'ideia' : 'ideias'} para hoje e ${grouped.fim_de_semana.length} para o fim de semana. Que tal escolher uma quando bater a vontade?`
      : grouped.hoje.length > 0
      ? `Você separou ${grouped.hoje.length} ${grouped.hoje.length === 1 ? 'coisa legal' : 'coisas legais'} para hoje. Sem cobrança — só um convite.`
      : `Você tem ${grouped.fim_de_semana.length} ${grouped.fim_de_semana.length === 1 ? 'plano gostoso' : 'planos gostosos'} esperando pelo fim de semana.`;

  return (
    <section className="px-5 pt-4 pb-2" aria-label="Seus planos">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-lg font-black tracking-tight text-neutral-900">
            Seus planos
          </h2>
          <span className="rounded-full border border-black/30 bg-neutral-100 px-2 py-0.5 text-[11px] font-bold text-neutral-600">
            {totalPendingPlans}
          </span>
        </div>
      </div>

      {/* Gentle invitation reminder for Hoje / Fim de semana */}
      {urgentInvitationCount > 0 && (
        <div className="mb-3.5 rounded-2xl border-2 border-black bg-[#FFF8DC] p-3 shadow-[2px_2px_0px_#000000] flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-black bg-[#FDC835] text-black">
              <Sparkles size={15} strokeWidth={2.5} />
            </div>
            <p className="text-xs font-bold text-neutral-800 leading-relaxed">
              {invitationText}
            </p>
          </div>
          {!remindersEnabled && onEnableReminders && (
            <button
              type="button"
              onClick={onEnableReminders}
              className="shrink-0 min-h-[34px] inline-flex items-center gap-1 rounded-xl border border-black bg-white px-2.5 py-1 text-[11px] font-black text-black hover:bg-neutral-50 cursor-pointer whitespace-nowrap"
              title="Ativar lembretes gentis"
            >
              <Bell size={12} />
              <span>Lembrar</span>
            </button>
          )}
        </div>
      )}

      <div className="space-y-4">
        {GROUP_META.map((group) => {
          const items = grouped[group.key];
          if (items.length === 0) return null;

          const visibleItems =
            group.key === 'sem_pressa' && !showAllSemPressa ? items.slice(0, 3) : items;

          return (
            <div key={group.key} className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-neutral-800">
                  {group.title} ({items.length})
                </span>
                <span className="text-[11px] font-medium text-neutral-500 truncate">
                  {group.subtitle}
                </span>
              </div>

              <div className="space-y-2.5">
                {visibleItems.map((link) => {
                  const intentionOpt = getIntentionOption(link.intention);
                  const whenText = getWhenLabel(link.when, link.scheduledDate);
                  const isPostponing = postponingId === link.id;

                  return (
                    <div
                      key={link.id}
                      className="rounded-2xl border-2.5 border-black bg-white p-3 shadow-[2.5px_2.5px_0px_#000000] transition-all"
                    >
                      <div
                        onClick={() => onOpenDetail(link)}
                        className="flex items-start gap-3 cursor-pointer"
                      >
                        {/* Thumbnail */}
                        {link.imageUrl ? (
                          <img
                            src={link.imageUrl}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="h-14 w-14 shrink-0 rounded-xl border-2 border-black object-cover bg-neutral-100"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : (
                          <div className="tucky-fallback-thumb flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-black bg-[#FAF6EE] text-xs font-black text-neutral-700 uppercase">
                            {link.domain ? link.domain.slice(0, 2) : 'LK'}
                          </div>
                        )}

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 text-[11px] font-bold text-neutral-600 truncate">
                            <span className="text-neutral-900 font-black">{intentionOpt.label}</span>
                            <span>·</span>
                            <span>{whenText}</span>
                            <span>·</span>
                            <span className="truncate">{getCollectionName(link.collectionId)}</span>
                          </div>

                          <h4 className="mt-0.5 text-sm font-black text-neutral-900 line-clamp-1">
                            {link.title || link.url}
                          </h4>

                          {link.intentionNote ? (
                            <p className="mt-0.5 text-xs font-medium text-neutral-600 line-clamp-1">
                              “{link.intentionNote}”
                            </p>
                          ) : (
                            <p className="mt-0.5 text-[11px] font-medium text-neutral-500 truncate">
                              {link.domain}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Quick Plan Actions: Fiz / Amei / Adiar */}
                      <div className="mt-2.5 pt-2.5 border-t border-black/10 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onMarkStatus(link, 'fiz')}
                          className="min-h-[38px] flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-black bg-[#D7F9E1] px-3 py-1.5 text-xs font-black text-neutral-900 shadow-[1.5px_1.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:brightness-95 cursor-pointer"
                        >
                          <Check size={14} strokeWidth={2.8} />
                          <span>Fiz</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onMarkStatus(link, 'amei')}
                          className="min-h-[38px] flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-black bg-[#FFE0EB] px-3 py-1.5 text-xs font-black text-neutral-900 shadow-[1.5px_1.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:brightness-95 cursor-pointer"
                        >
                          <Heart size={13} strokeWidth={2.6} className="fill-rose-500 text-rose-600" />
                          <span>Amei</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (isPostponing) {
                              setPostponingId(null);
                            } else {
                              setCustomDate(link.scheduledDate || getLocalIsoDate());
                              setPostponingId(link.id);
                            }
                          }}
                          className={`min-h-[38px] flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-black px-3 py-1.5 text-xs font-black shadow-[1.5px_1.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer ${
                            isPostponing ? 'bg-[#FDC835] text-black' : 'bg-white text-neutral-900 hover:bg-neutral-50'
                          }`}
                        >
                          <Clock size={13} strokeWidth={2.5} />
                          <span>Adiar</span>
                        </button>
                      </div>

                      {/* Gentle reschedule drawer */}
                      {isPostponing && (
                        <div className="mt-2.5 rounded-xl border-2 border-black/20 bg-[#FAF6EE] p-2.5 space-y-2">
                          <p className="text-[11px] font-bold text-neutral-700">
                            Mover sem pressa para quando fizer sentido:
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {link.when !== 'fim_de_semana' && (
                              <button
                                type="button"
                                onClick={() => {
                                  onPostpone(link, 'fim_de_semana');
                                  setPostponingId(null);
                                }}
                                className="min-h-[36px] rounded-lg border border-black bg-white px-2.5 py-1 text-xs font-black text-neutral-900 hover:bg-[#FDC835] cursor-pointer"
                              >
                                Fim de semana
                              </button>
                            )}
                            {link.when !== 'sem_pressa' && (
                              <button
                                type="button"
                                onClick={() => {
                                  onPostpone(link, 'sem_pressa');
                                  setPostponingId(null);
                                }}
                                className="min-h-[36px] rounded-lg border border-black bg-white px-2.5 py-1 text-xs font-black text-neutral-900 hover:bg-[#FDC835] cursor-pointer"
                              >
                                Sem pressa
                              </button>
                            )}
                            <div className="flex items-center gap-1.5 w-full sm:w-auto">
                              <input
                                type="date"
                                value={customDate}
                                min={getLocalIsoDate()}
                                onChange={(e) => setCustomDate(e.target.value)}
                                className="min-h-[36px] flex-1 rounded-lg border border-black bg-white px-2 py-1 text-xs font-bold text-neutral-900"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  onPostpone(link, 'data', customDate || getLocalIsoDate());
                                  setPostponingId(null);
                                }}
                                className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-black bg-[#FDC835] px-2.5 py-1 text-xs font-black text-black cursor-pointer"
                              >
                                <Calendar size={12} />
                                <span>Agendar</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {group.key === 'sem_pressa' && items.length > 3 && (
                <button
                  type="button"
                  onClick={() => setShowAllSemPressa(!showAllSemPressa)}
                  className="w-full min-h-[38px] inline-flex items-center justify-center gap-1 rounded-xl border border-black/25 bg-white/70 py-1.5 text-xs font-black text-neutral-700 hover:bg-white cursor-pointer"
                >
                  {showAllSemPressa ? (
                    <>
                      <ChevronUp size={14} />
                      <span>Mostrar menos</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown size={14} />
                      <span>Ver mais {items.length - 3} sem pressa</span>
                    </>
                  )}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
