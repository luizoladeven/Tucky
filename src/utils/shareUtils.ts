import { Collection, LinkIntention, LinkItem, LinkStatus, LinkWhen } from '../types';

export interface IntentionOption {
  value: LinkIntention;
  label: string;
  shortLabel: string;
  badgeText: string;
}

export interface WhenOption {
  value: LinkWhen;
  label: string;
  shortLabel: string;
}

export const INTENTION_OPTIONS: IntentionOption[] = [
  { value: 'fazer', label: 'Quero fazer', shortLabel: 'Fazer', badgeText: 'Quero fazer' },
  { value: 'comprar', label: 'Quero comprar', shortLabel: 'Comprar', badgeText: 'Quero comprar' },
  { value: 'estudar', label: 'Quero estudar', shortLabel: 'Estudar', badgeText: 'Quero estudar' },
  { value: 'rever', label: 'Quero rever', shortLabel: 'Rever', badgeText: 'Quero rever' },
  { value: 'guardar', label: 'Só guardar', shortLabel: 'Guardar', badgeText: 'Só guardar' },
];

export const WHEN_OPTIONS: WhenOption[] = [
  { value: 'hoje', label: 'Hoje', shortLabel: 'Hoje' },
  { value: 'fim_de_semana', label: 'Fim de semana', shortLabel: 'Fim de semana' },
  { value: 'data', label: 'Escolher data', shortLabel: 'Data' },
  { value: 'sem_pressa', label: 'Sem pressa', shortLabel: 'Sem pressa' },
];

export const STATUS_OPTIONS: { value: LinkStatus; label: string }[] = [
  { value: 'pendente', label: 'Pendentes' },
  { value: 'fiz', label: 'Fiz' },
];

export function getIntentionOption(intention?: LinkIntention): IntentionOption {
  return INTENTION_OPTIONS.find(opt => opt.value === intention) || INTENTION_OPTIONS[4];
}

export function getWhenLabel(when?: LinkWhen, scheduledDate?: string): string {
  if (when === 'hoje') return 'Hoje';
  if (when === 'fim_de_semana') return 'Fim de semana';
  if (when === 'data') {
    if (!scheduledDate) return 'Data marcada';
    try {
      const [y, m, d] = scheduledDate.split('-').map(Number);
      if (y && m && d) {
        const dt = new Date(y, m - 1, d);
        return dt.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
      }
    } catch {}
    return scheduledDate;
  }
  return 'Sem pressa';
}

export function getLocalIsoDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToIsoDate(days: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + days);
  return getLocalIsoDate(dt);
}

/**
 * Classifica um link pendente nos grupos da seção "Seus planos":
 * - hoje: marcado como "hoje" ou data específica para hoje (ou anterior)
 * - fim_de_semana: marcado como "fim_de_semana" ou data específica dentro dos próximos dias / fim de semana
 * - sem_pressa: marcado como "sem_pressa" (quando tem intenção ativa != 'guardar') ou data futura mais distante
 */
export function getPlanGroupForLink(link: LinkItem): 'hoje' | 'fim_de_semana' | 'sem_pressa' | null {
  const status = link.status || 'pendente';
  if (status !== 'pendente') return null;

  const when = link.when || 'sem_pressa';
  const intention = link.intention || 'guardar';

  if (when === 'hoje') return 'hoje';
  if (when === 'fim_de_semana') return 'fim_de_semana';

  if (when === 'data' && link.scheduledDate) {
    const todayIso = getLocalIsoDate();
    if (link.scheduledDate <= todayIso) return 'hoje';

    try {
      const [y, m, d] = link.scheduledDate.split('-').map(Number);
      const target = new Date(y, m - 1, d);
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const diffDays = Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays <= 6 && (target.getDay() === 0 || target.getDay() === 6)) {
        return 'fim_de_semana';
      }
      if (diffDays <= 2) {
        return 'fim_de_semana';
      }
    } catch {}
    return 'sem_pressa';
  }

  // Itens "sem_pressa" só aparecem em "Seus planos" quando têm uma intenção ativa escolhida
  // ou foram explicitamente agendados/anotados com intenção (evita lotar a Home com links antigos migrados como 'guardar' + 'sem_pressa').
  if (intention !== 'guardar' || (link.intentionNote && link.intentionNote.trim().length > 0)) {
    return 'sem_pressa';
  }

  return null;
}

export function isImageOnlyUrl(url?: string): boolean {
  return Boolean(url && url.startsWith('tucky://imagem/'));
}

export function createImagePlaceholderUrl(): string {
  return `tucky://imagem/${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function isVideoLink(link: LinkItem): boolean {
  const urlLower = (link.url || '').toLowerCase();
  const domainLower = (link.domain || '').toLowerCase();
  return Boolean(
    link.isVideo ||
    link.videoUrl ||
    urlLower.includes('/reel/') ||
    urlLower.includes('/reels/') ||
    urlLower.includes('/tv/') ||
    domainLower === 'instagr.am' ||
    urlLower.includes('instagr.am/') ||
    urlLower.includes('tiktok.com') ||
    urlLower.includes('youtube.com') ||
    urlLower.includes('youtu.be') ||
    urlLower.includes('vimeo.com') ||
    /\.(mp4|webm|mov|m4v)(\?|$)/i.test(urlLower) ||
    domainLower.includes('tiktok.com')
  );
}

/**
 * Extrai a URL real mesmo quando vem misturada com texto promocional ou legenda
 * (comum ao compartilhar do Instagram, TikTok, X, YouTube, Shopee, etc.).
 */
export function extractUrlFromSharedText(
  rawText?: string | null,
  rawUrl?: string | null,
  rawTitle?: string | null
): {
  extractedUrl: string;
  cleanText: string;
  cleanTitle: string;
} {
  const candidates = [rawUrl, rawText, rawTitle].filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
  const urlRegex = /(https?:\/\/[^\s<>"'`)\]]+|(?:www\.)[a-zA-Z0-9-]+(?:\.[a-zA-Z]{2,})+(?:\/[^\s<>"'`)\]]*)?)/gi;

  let foundUrl = '';

  for (const candidate of candidates) {
    const matches = candidate.match(urlRegex);
    if (matches && matches.length > 0) {
      let picked = matches[0].trim();
      // Remove pontuação colada no fim da frase (.,!?:;)
      picked = picked.replace(/[.,!?;:]+$/g, '');
      if (!/^https?:\/\//i.test(picked)) {
        picked = `https://${picked}`;
      }
      foundUrl = picked;
      break;
    }
  }

  //Fallback caso o usuário cole um domínio puro tipo "figma.com/file/123"
  if (!foundUrl) {
    for (const candidate of candidates) {
      const trimmed = candidate.trim();
      if (/^[a-zA-Z0-9-]+(\.[a-zA-Z]{2,})+(\/[^\s]*)?$/.test(trimmed)) {
        foundUrl = `https://${trimmed}`;
        break;
      }
    }
  }

  const stripUrlFrom = (val?: string | null) => {
    if (!val) return '';
    return val
      .replace(urlRegex, '')
      .replace(/\s+/g, ' ')
      .replace(/^[\s\-:|–—]+|[\s\-:|–—]+$/g, '')
      .trim();
  };

  const cleanText = stripUrlFrom(rawText);
  const cleanTitle = stripUrlFrom(rawTitle) || '';

  return {
    extractedUrl: foundUrl,
    cleanText,
    cleanTitle,
  };
}

/**
 * Normaliza URL para detecção de duplicados removendo www, barra final e parâmetros de rastreio comuns.
 */
export function normalizeUrlForDuplicateCheck(rawUrl?: string | null): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || isImageOnlyUrl(trimmed)) return '';

  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    const trackingParams = [
      'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
      'igsh', 'igshid', 'fbclid', 'gclid', 'si', 'feature', '_r', '_t', 's', 'share_id'
    ];
    trackingParams.forEach(param => parsed.searchParams.delete(param));
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    const pathname = parsed.pathname.replace(/\/+$/, '') || '';
    const search = parsed.searchParams.toString();
    return `${host}${pathname}${search ? `?${search}` : ''}`.toLowerCase();
  } catch {
    return trimmed.toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '');
  }
}

export function findDuplicateLink(links: LinkItem[], rawUrl?: string | null): LinkItem | undefined {
  const normalized = normalizeUrlForDuplicateCheck(rawUrl);
  if (!normalized) return undefined;
  return links.find(l => !l.deletedAt && normalizeUrlForDuplicateCheck(l.url) === normalized);
}

const COLLECTION_KEYWORD_HINTS: { keywords: string[]; colPatterns: string[]; reason: string }[] = [
  {
    keywords: ['receita', 'cozinha', 'bolo', 'comida', 'food', 'cook', 'tudogostoso', 'panelinha', 'allrecipes', 'jantar', 'cafe'],
    colPatterns: ['receita', 'cozinha', 'comida', 'culin', 'gastron', 'food'],
    reason: 'combina com receitas/culinária',
  },
  {
    keywords: ['shopee', 'mercadolivre', 'amazon', 'aliexpress', 'shein', 'magalu', 'produto', 'comprar', 'desconto', 'wishlist', 'tenis', 'roupa', 'look'],
    colPatterns: ['compra', 'desejo', 'wish', 'shop', 'casa', 'moda', 'look', 'presente'],
    reason: 'parece um item de compra ou desejo',
  },
  {
    keywords: ['youtube', 'coursera', 'udemy', 'alura', 'curso', 'aula', 'estudo', 'pdf', 'tutorial', 'docs', 'notion', 'github', 'medium', 'dev.to', 'artigo'],
    colPatterns: ['estud', 'aprend', 'curso', 'leitura', 'trabalho', 'dev', 'tech', 'refer', 'tutorial'],
    reason: 'parece material de estudo ou leitura',
  },
  {
    keywords: ['viagem', 'airbnb', 'booking', 'hotel', 'voo', 'roteiro', 'passeio', 'restaurante', 'cafe', 'lugar', 'mapa', 'trip'],
    colPatterns: ['viag', 'roteir', 'lugar', 'passei', 'travel', 'restaur'],
    reason: 'parece um lugar ou roteiro',
  },
  {
    keywords: ['figma', 'dribbble', 'behance', 'pinterest', 'design', 'inspo', 'ui', 'ux', 'fonte', 'paleta', 'decor'],
    colPatterns: ['design', 'inspir', 'refer', 'decor', 'arte', 'criativ', 'ideia'],
    reason: 'combina com inspiração visual',
  },
  {
    keywords: ['instagram', 'tiktok', 'reels', 'shorts', 'spotify', 'musica', 'filme', 'serie', 'letterboxd'],
    colPatterns: ['reel', 'video', 'social', 'entreten', 'filme', 'music', 'assistir', 'inspo'],
    reason: 'combina com vídeos e redes sociais',
  },
];

export function suggestCollectionForSave(
  collections: Collection[],
  context: {
    url?: string;
    title?: string;
    description?: string;
    domain?: string;
    isImageItem?: boolean;
    preferredCollectionId?: string;
  }
): { collectionId: string; reason: string | null } {
  if (collections.length === 0) {
    return { collectionId: '', reason: null };
  }

  if (context.preferredCollectionId && collections.some(c => c.id === context.preferredCollectionId)) {
    return { collectionId: context.preferredCollectionId, reason: 'coleção atual' };
  }

  const haystack = `${context.url || ''} ${context.domain || ''} ${context.title || ''} ${context.description || ''}`.toLowerCase();

  let bestCol: Collection | null = null;
  let bestScore = 0;
  let bestReason: string | null = null;

  for (const col of collections) {
    const colName = col.name.toLowerCase();
    let score = 0;
    let reason: string | null = null;

    // 1. Nome da coleção aparece no título/url/descrição
    const words = colName.split(/\s+/).filter(w => w.length >= 3);
    for (const w of words) {
      if (haystack.includes(w)) {
        score += 5;
        reason = `menciona "${col.name}"`;
      }
    }

    // 2. Regras semânticas por domínio e palavras-chave
    for (const hint of COLLECTION_KEYWORD_HINTS) {
      const matchedKeyword = hint.keywords.some(kw => haystack.includes(kw));
      const matchedCol = hint.colPatterns.some(pat => colName.includes(pat));
      if (matchedKeyword && matchedCol) {
        score += 4;
        reason = hint.reason;
      }
    }

    // 3. Prints/fotos combinam com coleções visuais/ideias/prints
    if (context.isImageItem && ['print', 'foto', 'imagem', 'refer', 'inspir', 'ideia', 'geral'].some(p => colName.includes(p))) {
      score += 3;
      reason = 'ideal para prints e referências';
    }

    if (score > bestScore) {
      bestScore = score;
      bestCol = col;
      bestReason = reason;
    }
  }

  if (bestCol && bestScore > 0) {
    return { collectionId: bestCol.id, reason: bestReason };
  }

  // Fallback para primeira coleção raiz
  const firstRoot = collections.find(c => !c.parentId) || collections[0];
  return { collectionId: firstRoot.id, reason: null };
}

/**
 * Comprime uma imagem da galeria/câmera/compartilhamento para JPEG reduzido no cliente
 * mantendo boa nitidez para cards e salvamento leve no banco.
 */
export async function compressImageFile(
  file: Blob,
  maxDimension = 1280,
  quality = 0.78
): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'));
    reader.onload = () => {
      const src = reader.result as string;
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagem inválido ou corrompido.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ dataUrl: src, width, height });
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve({ dataUrl, width: canvas.width, height: canvas.height });
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export function matchesLinkQuery(link: LinkItem, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;

  const intentionOpt = getIntentionOption(link.intention);
  const whenLabel = getWhenLabel(link.when, link.scheduledDate).toLowerCase();
  const statusLabel = link.status === 'fiz' ? 'fiz concluido' : 'pendente';

  return Boolean(
    link.title.toLowerCase().includes(q) ||
    link.url.toLowerCase().includes(q) ||
    link.domain.toLowerCase().includes(q) ||
    (link.description && link.description.toLowerCase().includes(q)) ||
    (link.notes && link.notes.toLowerCase().includes(q)) ||
    (link.intentionNote && link.intentionNote.toLowerCase().includes(q)) ||
    (link.intention && link.intention.toLowerCase().includes(q)) ||
    intentionOpt.label.toLowerCase().includes(q) ||
    whenLabel.includes(q) ||
    statusLabel.includes(q) ||
    (link.tags && link.tags.some(t => t.toLowerCase().includes(q)))
  );
}
