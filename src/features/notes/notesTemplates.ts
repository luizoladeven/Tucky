import { NoteItem, NoteThemeId, NoteBanner, NoteContentBlock, NoteStickerPlacement } from '../../types';

export interface NoteTemplateDefinition {
  id: string;
  namePt: string;
  nameEn: string;
  descPt: string;
  descEn: string;
  themeId: NoteThemeId;
  banner: NoteBanner;
  coverIcon: string;
  mood: string;
  titleFont: string;
  bodyFont: string;
  stickers: NoteStickerPlacement[];
  buildBlocks: (isBR: boolean) => NoteContentBlock[];
}

export const NOTE_TEMPLATES: NoteTemplateDefinition[] = [
  {
    id: 'personal-diary',
    namePt: 'Diário Pessoal',
    nameEn: 'Personal Diary',
    descPt: 'Reflexões do dia, humor e memórias especiais.',
    descEn: 'Daily reflections, mood, and gentle memories.',
    themeId: 'midnight',
    banner: { type: 'preset', presetId: 'midnight-moon', overlayTag: 'good vibes ♡' },
    coverIcon: 'moon-crescent-glow',
    mood: 'Feliz',
    titleFont: 'caveat',
    bodyFont: 'caveat',
    stickers: [
      { id: 'st-1', stickerId: 'cat-cloud-sleep', kind: 'animated', placement: 'banner-corner', size: 68, rotation: -4 },
      { id: 'st-2', stickerId: 'star-sketch-gold', kind: 'svg', placement: 'title-right', size: 42, rotation: 8 },
    ],
    buildBlocks: (isBR) => [
      { id: 'b1', type: 'checklist', text: isBR ? 'Aprender algo novo ✨' : 'Learn something gentle today ✨', checked: true },
      { id: 'b2', type: 'checklist', text: isBR ? 'Organizar meus projetos' : 'Organize my creative desk', checked: false },
      { id: 'b3', type: 'checklist', text: isBR ? 'Reservar 20 min só para mim' : 'Take 20 quiet minutes for myself', checked: false },
      {
        id: 'b4',
        type: 'quote',
        text: isBR
          ? 'Pequenos passos tranquilos também constroem dias inesquecíveis.'
          : 'Quiet small steps still build unforgettable days.',
      },
      {
        id: 'b5',
        type: 'sticker',
        stickerId: 'cat-cloud-hearts',
        stickerKind: 'animated',
        stickerSize: 74,
        stickerCaption: isBR ? 'Sonhe alto!' : 'Dream big!',
      },
    ],
  },
  {
    id: 'daily-thoughts',
    namePt: 'Pensamentos do Dia',
    nameEn: 'Daily Thoughts',
    descPt: 'Um refúgio leve para ideias soltas e clareza mental.',
    descEn: 'A calm space for unfiltered thoughts and clarity.',
    themeId: 'cozy-paper',
    banner: { type: 'preset', presetId: 'cozy-linen' },
    coverIcon: 'coffee-cozy-mug',
    mood: 'Calmo',
    titleFont: 'lora',
    bodyFont: 'nunito',
    stickers: [
      { id: 'st-1', stickerId: 'coffee-cozy-mug', kind: 'animated', placement: 'banner-corner', size: 62, rotation: 0 },
    ],
    buildBlocks: (isBR) => [
      { id: 'b1', type: 'heading', level: 2, text: isBR ? 'O que está na minha mente agora' : 'What is on my mind today' },
      {
        id: 'b2',
        type: 'paragraph',
        text: isBR
          ? 'Hoje comecei a manhã sem pressa, com chá quente e algumas páginas em branco esperando pelas próximas ideias.'
          : 'Started the morning slowly with warm tea and a blank page waiting for honest thoughts.',
      },
      { id: 'b3', type: 'divider', dividerStyle: 'dots' },
      {
        id: 'b4',
        type: 'callout',
        calloutTone: 'warm',
        text: isBR ? 'Lembrete gentil: foco em uma coisa de cada vez.' : 'Gentle reminder: focus on one meaningful thing at a time.',
      },
    ],
  },
  {
    id: 'weekly-planner',
    namePt: 'Planner Semanal',
    nameEn: 'Weekly Planner',
    descPt: 'Prioridades da semana, metas e checklist prático.',
    descEn: 'Weekly priorities, focus habits, and clear tasks.',
    themeId: 'tucky-yellow',
    banner: { type: 'preset', presetId: 'cozy-cafe' },
    coverIcon: 'tucky-mascot-happy',
    mood: 'Focado',
    titleFont: 'nunito',
    bodyFont: 'dm-sans',
    stickers: [
      { id: 'st-1', stickerId: 'tucky-mascot-happy', kind: 'animated', placement: 'banner-corner', size: 62, rotation: -5 },
    ],
    buildBlocks: (isBR) => [
      { id: 'b1', type: 'heading', level: 2, text: isBR ? 'Top 3 Prioridades' : 'Top 3 Priorities' },
      { id: 'b2', type: 'checklist', text: isBR ? 'Finalizar apresentação principal' : 'Finish main project milestone', checked: false },
      { id: 'b3', type: 'checklist', text: isBR ? 'Caminhada ou treino 3x' : 'Move my body 3 times', checked: true },
      { id: 'b4', type: 'checklist', text: isBR ? 'Organizar coleções do Tucky' : 'Clean up saved Tucky links', checked: false },
      { id: 'b5', type: 'divider', dividerStyle: 'line' },
      { id: 'b6', type: 'callout', calloutTone: 'accent', text: isBR ? 'Vitória da semana: manter constância sem exaustão.' : 'Weekly intention: steady rhythm without burnout.' },
    ],
  },
  {
    id: 'study-notes',
    namePt: 'Notas de Estudo',
    nameEn: 'Study Notes',
    descPt: 'Resumos claros, tópicos-chave e revisões.',
    descEn: 'Structured study summaries, key concepts, and review.',
    themeId: 'dark-academia',
    banner: { type: 'preset', presetId: 'academia-library' },
    coverIcon: 'tucky-mascot-study',
    mood: 'Focado',
    titleFont: 'playfair',
    bodyFont: 'lora',
    stickers: [
      { id: 'st-1', stickerId: 'tucky-mascot-study', kind: 'svg', placement: 'banner-corner', size: 60, rotation: 3 },
    ],
    buildBlocks: (isBR) => [
      { id: 'b1', type: 'heading', level: 2, text: isBR ? 'Conceitos Principais' : 'Core Concepts' },
      { id: 'b2', type: 'bullet_list', text: isBR ? 'Definição central e contexto histórico' : 'Core definition and context' },
      { id: 'b3', type: 'bullet_list', text: isBR ? 'Exemplos práticos aplicados' : 'Applied real-world examples' },
      { id: 'b4', type: 'quote', text: isBR ? '“Ensinar a si mesmo com suas próprias palavras fixa o conhecimento.”' : '“Explaining an idea in your own words reveals true mastery.”' },
      { id: 'b5', type: 'checklist', text: isBR ? 'Revisar flashcards antes de dormir' : 'Review summary notes tomorrow', checked: false },
    ],
  },
  {
    id: 'travel-journal',
    namePt: 'Diário de Viagem',
    nameEn: 'Travel Journal',
    descPt: 'Roteiros, lugares descobertos e links guardados.',
    descEn: 'Itineraries, hidden gems, and saved travel guides.',
    themeId: 'cozy-paper',
    banner: { type: 'preset', presetId: 'cozy-desk' },
    coverIcon: 'flower-botanical-daisy',
    mood: 'Inspirado',
    titleFont: 'playfair',
    bodyFont: 'dm-sans',
    stickers: [
      { id: 'st-1', stickerId: 'washi-pink-dots', kind: 'svg', placement: 'banner-corner', size: 64, rotation: -6 },
    ],
    buildBlocks: (isBR) => [
      { id: 'b1', type: 'heading', level: 2, text: isBR ? 'Lugares que quero visitar' : 'Places on my itinerary' },
      { id: 'b2', type: 'numbered_list', text: isBR ? 'Café da manhã perto do mirante' : 'Morning espresso by the sea view' },
      { id: 'b3', type: 'numbered_list', text: isBR ? 'Livraria independente do centro' : 'Hidden neighborhood bookshop' },
      { id: 'b4', type: 'numbered_list', text: isBR ? 'Pôr do sol com câmera analógica' : 'Golden hour walk with camera' },
      { id: 'b5', type: 'caption', text: isBR ? 'Dica: anexe links de restaurantes do Tucky aqui embaixo!' : 'Tip: attach saved restaurant links from Tucky below!' },
    ],
  },
  {
    id: 'business-ideas',
    namePt: 'Ideias de Negócio',
    nameEn: 'Business Ideas',
    descPt: 'Conceitos, público, diferenciais e próximos passos.',
    descEn: 'Product thesis, audience notes, and validation steps.',
    themeId: 'minimal',
    banner: { type: 'preset', presetId: 'minimal-arch' },
    coverIcon: 'sparkle-trio-gold',
    mood: 'Criativo',
    titleFont: 'space-grotesk',
    bodyFont: 'inter',
    stickers: [
      { id: 'st-1', stickerId: 'sparkle-trio-gold', kind: 'animated', placement: 'title-right', size: 46, rotation: 0 },
    ],
    buildBlocks: (isBR) => [
      { id: 'b1', type: 'callout', calloutTone: 'accent', text: isBR ? 'Problema real que queremos resolver com simplicidade.' : 'Core problem worth solving simply and thoughtfully.' },
      { id: 'b2', type: 'heading', level: 2, text: isBR ? 'Hipóteses iniciais' : 'Early Hypotheses' },
      { id: 'b3', type: 'bullet_list', text: isBR ? 'Público-alvo principal e dor imediata' : 'Primary audience and immediate pain point' },
      { id: 'b4', type: 'bullet_list', text: isBR ? 'Versão mínima testável em 7 dias' : '7-day testable prototype scope' },
      { id: 'b5', type: 'checklist', text: isBR ? 'Conversar com 5 pessoas interessadas' : 'Interview 5 target users', checked: false },
    ],
  },
  {
    id: 'shopping-wishlist',
    namePt: 'Lista de Desejos',
    nameEn: 'Shopping Wishlist',
    descPt: 'Peças favoritas, links e orçamento organizado.',
    descEn: 'Curated wishlist items, saved links, and budget notes.',
    themeId: 'soft-pink',
    banner: { type: 'preset', presetId: 'pink-hearts' },
    coverIcon: 'bow-coquette-pink',
    mood: 'Feliz',
    titleFont: 'playfair',
    bodyFont: 'dm-sans',
    stickers: [
      { id: 'st-1', stickerId: 'bow-coquette-pink', kind: 'svg', placement: 'banner-corner', size: 64, rotation: -8 },
    ],
    buildBlocks: (isBR) => [
      { id: 'b1', type: 'checklist', text: isBR ? 'Caneca artesanal de cerâmica creme' : 'Handmade cream ceramic mug', checked: false },
      { id: 'b2', type: 'checklist', text: isBR ? 'Caderno pontilhado capa dura' : 'Hardcover dotted linen notebook', checked: true },
      { id: 'b3', type: 'checklist', text: isBR ? 'Luminária quente de mesa' : 'Warm amber desk lamp', checked: false },
      { id: 'b4', type: 'callout', calloutTone: 'soft', text: isBR ? 'Regra de ouro: esperar 7 dias antes de comprar por impulso.' : 'Cozy rule: wait 7 days before impulse buying.' },
    ],
  },
  {
    id: 'recipe-collection',
    namePt: 'Caderno de Receitas',
    nameEn: 'Recipe Collection',
    descPt: 'Ingredientes, modo de preparo e segredinhos.',
    descEn: 'Ingredients, preparation steps, and kitchen notes.',
    themeId: 'botanical',
    banner: { type: 'preset', presetId: 'botanical-herbs' },
    coverIcon: 'flower-botanical-daisy',
    mood: 'Aconchego',
    titleFont: 'lora',
    bodyFont: 'dm-sans',
    stickers: [
      { id: 'st-1', stickerId: 'flower-botanical-daisy', kind: 'svg', placement: 'banner-corner', size: 58, rotation: 6 },
    ],
    buildBlocks: (isBR) => [
      { id: 'b1', type: 'heading', level: 2, text: isBR ? 'Ingredientes' : 'Ingredients' },
      { id: 'b2', type: 'checklist', text: isBR ? '2 xícaras de farinha peneirada' : '2 cups sifted flour', checked: false },
      { id: 'b3', type: 'checklist', text: isBR ? '1 colher de extrato de baunilha' : '1 tsp pure vanilla extract', checked: false },
      { id: 'b4', type: 'heading', level: 2, text: isBR ? 'Modo de preparo' : 'Preparation' },
      { id: 'b5', type: 'numbered_list', text: isBR ? 'Misture os ingredientes secos suavemente.' : 'Gently whisk the dry ingredients.' },
      { id: 'b6', type: 'numbered_list', text: isBR ? 'Asse em forno baixo até dourar e perfumar a casa.' : 'Bake low until golden and fragrant.' },
    ],
  },
  {
    id: 'moodboard',
    namePt: 'Moodboard Criativo',
    nameEn: 'Creative Moodboard',
    descPt: 'Estética, paleta, referências visuais e adesivos.',
    descEn: 'Aesthetics, color direction, visual pins, and stickers.',
    themeId: 'y2k',
    banner: { type: 'preset', presetId: 'y2k-stars' },
    coverIcon: 'butterfly-lavender',
    mood: 'Inspirado',
    titleFont: 'space-grotesk',
    bodyFont: 'dm-sans',
    stickers: [
      { id: 'st-1', stickerId: 'butterfly-lavender', kind: 'animated', placement: 'banner-corner', size: 64, rotation: -6 },
      { id: 'st-2', stickerId: 'star-gold-kawaii', kind: 'animated', placement: 'title-right', size: 46, rotation: 10 },
    ],
    buildBlocks: (isBR) => [
      { id: 'b1', type: 'paragraph', text: isBR ? 'Palavras-chave da estética: brilho suave, nostalgia digital, texturas táteis e contraste onírico.' : 'Aesthetic keywords: soft glow, digital nostalgia, tactile textures, dreamy contrast.' },
      { id: 'b2', type: 'divider', dividerStyle: 'stars' },
      { id: 'b3', type: 'caption', text: isBR ? 'Adicione imagens ou GIFs abaixo para compor sua colagem!' : 'Add images or animated stickers below to build your collage!' },
    ],
  },
  {
    id: 'project-planner',
    namePt: 'Planejador de Projeto',
    nameEn: 'Project Planner',
    descPt: 'Escopo, marcos de entrega, referências e links.',
    descEn: 'Scope, delivery milestones, and reference links.',
    themeId: 'minimal',
    banner: { type: 'preset', presetId: 'minimal-sand' },
    coverIcon: 'clip-brass',
    mood: 'Focado',
    titleFont: 'inter',
    bodyFont: 'inter',
    stickers: [
      { id: 'st-1', stickerId: 'clip-brass', kind: 'svg', placement: 'banner-corner', size: 54, rotation: -8 },
    ],
    buildBlocks: (isBR) => [
      { id: 'b1', type: 'heading', level: 2, text: isBR ? 'Objetivo do Projeto' : 'Project Goal' },
      { id: 'b2', type: 'paragraph', text: isBR ? 'Entregar uma experiência refinada, útil e clara do início ao fim.' : 'Ship a focused, thoughtful outcome with clear milestones.' },
      { id: 'b3', type: 'heading', level: 2, text: isBR ? 'Marcos' : 'Milestones' },
      { id: 'b4', type: 'checklist', text: isBR ? 'Pesquisa e referências visuais' : 'Research & visual direction', checked: true },
      { id: 'b5', type: 'checklist', text: isBR ? 'Prototipagem e validação' : 'Build & validate', checked: false },
      { id: 'b6', type: 'checklist', text: isBR ? 'Revisão final e lançamento' : 'Final polish & launch', checked: false },
    ],
  },
  {
    id: 'reading-journal',
    namePt: 'Diário de Leitura',
    nameEn: 'Reading Journal',
    descPt: 'Livro atual, citações favoritas e impressões.',
    descEn: 'Current read, favorite quotes, and chapter reflections.',
    themeId: 'dark-academia',
    banner: { type: 'preset', presetId: 'academia-desk' },
    coverIcon: 'book-open-journal',
    mood: 'Sonhador',
    titleFont: 'playfair',
    bodyFont: 'lora',
    stickers: [
      { id: 'st-1', stickerId: 'book-open-journal', kind: 'svg', placement: 'banner-corner', size: 62, rotation: 0 },
    ],
    buildBlocks: (isBR) => [
      { id: 'b1', type: 'heading', level: 2, text: isBR ? 'Citações que marcaram' : 'Favorite Quotes' },
      { id: 'b2', type: 'quote', text: isBR ? '“Ler é conversar em silêncio com mentes de outro tempo.”' : '“Reading is a quiet conversation across time.”' },
      { id: 'b3', type: 'heading', level: 2, text: isBR ? 'Minhas impressões' : 'Personal Takeaways' },
      { id: 'b4', type: 'paragraph', text: isBR ? 'O ritmo dos primeiros capítulos constrói uma atmosfera envolvente e cheia de detalhes sutis.' : 'The opening chapters build a rich atmosphere full of subtle details.' },
    ],
  },
  {
    id: 'gratitude-journal',
    namePt: 'Diário de Gratidão',
    nameEn: 'Gratitude Journal',
    descPt: 'Três motivos de gratidão e intenções de paz.',
    descEn: 'Three daily gratitudes and peaceful intentions.',
    themeId: 'botanical',
    banner: { type: 'preset', presetId: 'botanical-leaves' },
    coverIcon: 'heart-double-pink',
    mood: 'Grato',
    titleFont: 'lora',
    bodyFont: 'nunito',
    stickers: [
      { id: 'st-1', stickerId: 'heart-double-pink', kind: 'animated', placement: 'banner-corner', size: 58, rotation: -4 },
    ],
    buildBlocks: (isBR) => [
      { id: 'b1', type: 'heading', level: 2, text: isBR ? '3 coisas pelas quais sou grato hoje' : '3 things I am grateful for today' },
      { id: 'b2', type: 'numbered_list', text: isBR ? 'A luz da manhã entrando pela janela' : 'Morning sunlight through the window' },
      { id: 'b3', type: 'numbered_list', text: isBR ? 'Uma conversa sincera que aqueceu o coração' : 'An honest conversation that warmed my day' },
      { id: 'b4', type: 'numbered_list', text: isBR ? 'Saúde e tranquilidade para criar' : 'Energy and calm to create' },
      { id: 'b5', type: 'quote', text: isBR ? 'Agradecendo pelo simples, tudo floresce.' : 'Gratitude turns what we have into enough.' },
    ],
  },
];

export function createNotePayloadFromTemplate(
  template: NoteTemplateDefinition,
  isBR: boolean
): Omit<NoteItem, 'id' | 'createdAt' | 'updatedAt'> {
  const todayFormatted = new Intl.DateTimeFormat(isBR ? 'pt-BR' : 'en-US', {
    day: 'numeric',
    month: 'short',
  }).format(new Date());

  return {
    title: isBR ? template.namePt : template.nameEn,
    subtitle: isBR ? template.descPt : template.descEn,
    contentBlocks: template.buildBlocks(isBR),
    themeId: template.themeId,
    banner: template.banner,
    fontConfig: {
      titleFont: template.titleFont,
      bodyFont: template.bodyFont,
      sizeScale: 'md',
      weight: 'normal',
      align: 'left',
      lineHeight: 'relaxed',
    },
    colorConfig: {},
    stickers: template.stickers,
    mood: template.mood,
    noteDate: isBR ? `Hoje, ${todayFormatted}` : `Today, ${todayFormatted}`,
    coverIcon: template.coverIcon,
    isPinned: false,
  };
}
