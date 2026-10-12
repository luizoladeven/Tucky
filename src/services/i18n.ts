import { AppLocale, UserProfile } from '../types';

export interface PricingPlan {
  id: 'monthly' | 'yearly';
  name: string;
  priceFormatted: string;
  periodFormatted: string;
  perMonthFormatted: string;
  badge: string;
  subtext: string;
  ctaText: string;
}

export interface LocaleConfig {
  locale: AppLocale;
  country: 'BR' | 'US';
  currency: 'BRL' | 'USD';
  currencySymbol: string;
  monthlyPrice: string;
  yearlyPrice: string;
  yearlyPerMonth: string;
}

export const LOCALE_CONFIGS: Record<AppLocale, LocaleConfig> = {
  'pt-BR': {
    locale: 'pt-BR',
    country: 'BR',
    currency: 'BRL',
    currencySymbol: 'R$',
    monthlyPrice: '16,99',
    yearlyPrice: '119,99',
    yearlyPerMonth: '10,00',
  },
  'en-US': {
    locale: 'en-US',
    country: 'US',
    currency: 'USD',
    currencySymbol: '$',
    monthlyPrice: '13.99',
    yearlyPrice: '119.99',
    yearlyPerMonth: '10.00',
  },
};

export const translations = {
  'pt-BR': {
    // General
    appName: 'Tucky',
    appSubtitle: 'Gerenciador de Links & Favoritos',
    version: 'Versão 1.2.0',
    cancel: 'Cancelar',
    close: 'Fechar',
    ok: 'OK',
    save: 'Salvar',
    saveChanges: 'Salvar alterações',
    saveChangesBtn: 'Salvar alterações',
    delete: 'Excluir',
    edit: 'Editar',
    share: 'Compartilhar',
    move: 'Mover',
    back: 'Voltar',
    select: 'Selecionar',
    selectAll: 'Selecionar Tudo',
    deselectAll: 'Desmarcar Tudo',
    selected: 'selecionado(s)',
    loading: 'Carregando...',
    loadingTitle: 'Carregando título...',
    new: 'Novo',
    newCollection: 'Nova Coleção',
    createNow: 'Criar agora',
    link: 'link',
    links: 'links',
    searchPlaceholder: 'Buscar...',
    clear: 'Limpar',

    // Main / Dashboard
    headline1: 'Salve agora.',
    headline2: 'Encontre quando quiser.',
    quickSavePlaceholder: 'Cole o link para salvar rápido',
    pasteFromClipboard: 'Colar da área de transferência',
    myCollections: 'Minhas Coleções',
    noCollectionsTitle: 'Nenhuma Coleção Ainda',
    noCollectionsYet: 'Nenhuma Coleção Ainda',
    noCollectionsDesc: 'Comece a organizar seus links criando sua primeira coleção.',
    noCollectionsYetDesc: 'Comece a organizar seus links criando sua primeira coleção.',
    unlockProBannerTitle: 'Desbloqueie o Tucky Pro',
    unlockProBannerDesc: 'Coleções ilimitadas, tags e backup na nuvem',
    view: 'Ver',

    // Quick save & Toasts
    savedToCollection: (name: string) => `Salvo em "${name}"!`,
    couldNotSaveLink: 'Não foi possível salvar o link. Tente novamente.',
    noUrlTitle: 'Sem URL',
    noUrlMessage: 'Por favor, insira um link para salvar',
    noUrlAlertTitle: 'Sem URL',
    noUrlAlertMessage: 'Por favor, insira um link para salvar',
    linkSaved: 'Link salvo no Tucky!',
    linkUpdated: 'Link atualizado!',
    linkDeleted: 'Link excluído!',
    pinnedToTop: 'Fixado no topo 📌',
    unpinned: 'Desafixado',
    bulkDeleted: (count: number) => `${count} links excluídos`,
    bulkMoved: (count: number, name: string) => `Movidos ${count} links para "${name}"`,
    collectionDeleted: (name: string) => `Coleção "${name}" excluída`,
    collectionUpdated: (name: string) => `Coleção "${name}" atualizada`,
    collectionCreated: (name: string) => `Coleção "${name}" criada!`,
    sharedLink: 'Link compartilhado!',
    copiedToClipboard: 'Link copiado para a área de transferência!',
    sharedCollection: 'Coleção compartilhada!',
    collectionCopied: 'Lista da coleção copiada!',
    freeLimitReachedCollections: 'Limite gratuito atingido! Faça upgrade para coleções ilimitadas.',
    freeLimitReachedLinks: 'Limite gratuito atingido! Faça upgrade para links ilimitados.',
    backupDownloaded: 'Backup baixado com sucesso!',
    backupRestored: 'Backup restaurado com sucesso!',
    allDataCleared: 'Todos os dados foram apagados',
    welcomePro: 'Bem-vindo ao Tucky Pro! 👑',
    switchedFree: 'Alternado para o Plano Gratuito',
    welcomeToast: 'Bem-vindo ao Tucky! Salve seu primeiro link.',

    // Collection Detail
    searchInFolder: 'Buscar na pasta...',
    searchInFolderEmpty: 'Nenhum link encontrado nesta pasta',
    allLinksCount: (count: number) => `TODOS OS LINKS (${count})`,
    subcollectionsCount: (count: number) => `${count} subcoleções`,
    noLinksYet: 'Nenhum link ainda',
    tapPlusOrShare: 'Toque em + ou compartilhe para salvar um.',
    seeHow: 'Ver como',
    saveLinksFromAnyApp: 'Salvar links de qualquer app',
    saveLinksFromAnyAppDesc: 'No Android, compartilhar para o Tucky abre o app para você escolher onde salvar.',
    howStep1: 'Abra um link no Chrome, Instagram, TikTok, X ou outro app.',
    howStep2: 'Toque no botão Compartilhar do app.',
    howStep3: 'Escolha o Tucky no menu de compartilhamento do Android. Role ou abra a lista completa se não estiver visível.',
    howStep3Note: 'A posição pode variar por aparelho. Role ou abra a lista completa se necessário.',
    howStep4: 'No Tucky, escolha uma coleção, se quiser fixe o link, e toque em Salvar.',
    shareWith: 'Compartilhar com',
    done: 'Concluir',
    noLinksInCollection: 'Nenhum link nesta coleção ainda',
    noLinksInCollectionDesc: 'Comece a organizar adicionando ou salvando links rápidos aqui.',
    addFirstLink: 'Adicionar primeiro link',
    moveLinksTitle: (count: number) => `Mover ${count} Links`,
    chooseDestination: 'Escolha a coleção de destino:',
    shareCollection: 'Compartilhar Coleção',
    addLinkAction: 'Adicionar Link',
    selectLinks: 'Selecionar Links',
    createSubcollection: 'Criar Subcoleção',
    createSubcollectionIn: (name: string) => `Criar subcoleção em "${name}"`,
    subcollectionsProOnly: 'Subcoleções são exclusivas do plano Pro 👑',
    editCollection: 'Editar Coleção',
    deleteCollection: 'Excluir Coleção',
    confirmDeleteCollection: (name: string) => `Excluir "${name}" e todos os seus links salvos?`,
    confirmBulkDelete: (count: number) => `Excluir ${count} links permanentemente?`,
    nothingToShareTitle: 'Nada para compartilhar',
    nothingToShareDesc: 'Esta coleção não possui links.',
    deleteCollectionModalTitle: 'Excluir coleção',
    deleteCollectionModalDesc: 'Tem certeza de que deseja excluir esta coleção? Isso não poderá ser desfeito.',
    deleteUpper: 'EXCLUIR',
    editUpper: 'EDITAR',
    shareUpper: 'COMPARTILHAR',

    // Hold Actions Sheet
    openInBrowser: 'Abrir no Navegador',
    go: 'Ir',
    pinToTop: 'Fixar no Topo',
    unpinFromTop: 'Desafixar do Topo',
    editTitleTags: 'Editar Título e Tags',
    moveToAnotherCollection: 'Mover para Outra Coleção',
    deleteLink: 'Excluir Link',

    // Add / Edit Collection Modal
    addCollectionTitle: 'Adicionar nova coleção',
    editCollectionTitle: 'Editar coleção',
    collectionNameLabel: 'NOME',
    collectionNamePlaceholder: 'ex: Viagens, Ideias de Design, Receitas...',
    collectionColorLabel: 'COR',
    collectionIconLabel: 'ÍCONE',
    createCollectionBtn: 'Criar coleção',

    // Add / Edit Link Modal
    addLinkTitle: 'Salvar Novo Link',
    editLinkTitle: 'Editar Link',
    urlLabel: 'URL',
    titleLabel: 'Título',
    titlePlaceholder: 'Título personalizado...',
    collectionLabel: 'Coleção',
    tagsLabel: 'Tags (digite e pressione enter ou vírgula)',
    tagsPlaceholder: 'ex: video, pesquisa, compras',
    pinToTopLabel: 'Fixar no topo',
    saveLinkBtn: 'Salvar Link no Tucky',
    saveLinkToTucky: 'Salvar Link no Tucky',

    // Library Search View
    searchLibraryPlaceholder: 'Buscar coleções ou links...',
    yourLibrary: 'SUA BIBLIOTECA',
    yourLibraryTitle: 'SUA BIBLIOTECA',
    collectionsTab: 'Coleções',
    linksTab: 'Links',
    pinnedTab: 'Fixados',
    tagsTab: 'Tags',
    noLinksMatchFilter: 'Nenhum link corresponde ao filtro',
    statCollections: 'Coleções',
    statLinks: 'Links',
    statPinned: 'Fixados',
    statTags: 'Tags',
    filteringByTag: (tag: string) => `Filtrando por #${tag}`,
    clearTag: 'Limpar tag',
    browseByTag: 'Navegar por Tags',
    collectionsHeader: (count: number) => `Coleções (${count})`,
    linksHeader: (count: number) => `Links (${count})`,
    noCollectionsFound: 'Nenhuma coleção encontrada',
    noLinksFound: 'Nenhum link corresponde à busca ou filtro',

    // Settings View
    settingsTitle: 'Configurações',
    planSectionTitle: 'PLANO',
    proActive: 'PRO ATIVO',
    freePlan: 'PLANO GRÁTIS',
    tuckyPro: 'Tucky Pro',
    tuckyFree: 'Tucky Free',
    usageFreeEveryday: 'USO (4 salvamentos grátis por dia)',
    linksToday: 'Links hoje',
    upgradeForMoreArrow: 'Fazer upgrade para mais',
    linksSavedCount: 'Links salvos',
    collectionsCount: 'Coleções',
    unlimited: 'Ilimitado',
    upgradeForMore: 'Fazer upgrade',
    manageSubscription: 'Gerenciar Assinatura',
    preferencesTitle: 'PREFERÊNCIAS',
    languageRegion: 'Idioma e Região',
    languageRegionDesc: 'Detectado pelo seu ID / Localização',
    currentLanguageName: 'Português (Brasil) - R$',
    changeLanguagePrompt: 'Alternar Idioma & Moeda',
    detectedUserId: 'ID do Usuário',
    detectedLocation: 'Localização identificada: Brasil 🇧🇷',
    hapticFeedback: 'Feedback Tátil',
    hapticDesc: 'Vibrações ao salvar e executar ações',
    reminders: 'Lembretes de Novos Links',
    remindersDesc: 'Notificações para ler artigos salvos',
    remindersEnabled: 'Lembretes ativados!',
    remindersDisabled: 'Lembretes desativados',
    appearanceMode: 'Modo de Aparência',
    cozyPaper: 'Papel Aconchegante (Cozy)',
    cleanLight: 'Claro Moderno (Clean)',
    cozyDark: 'Cozy Dark (Escuro Confortável)',
    cozyPink: 'Cozy Pink 🩷 (Rosa Suave)',
    themeSet: (t: string) => `Tema alterado para ${t}`,

    yourTuckyDataTitle: 'SEUS DADOS NO TUCKY',
    exportBackup: 'Exportar Backup',
    exportBackupDesc: 'Exporte um arquivo de backup para salvar onde quiser',
    restoreBackup: 'Restaurar de Backup',
    restoreBackupDesc: 'Restaure a partir de um arquivo de backup do Tucky',

    importOtherAppsTitle: 'IMPORTAR DE OUTROS APPS',
    importBookmarks: 'Importar Favoritos',
    importBookmarksDesc: 'Exportações HTML do Chrome, Safari, Firefox',
    importedBookmarksCount: (count: number) => `${count} favoritos importados com sucesso!`,

    supportTitle: 'SUPORTE',
    howTo: 'Como Usar',
    howToDesc: 'Gestos interativos e guia rápido',
    sendFeedback: 'Enviar Feedback',
    sendFeedbackDesc: 'Relatar um problema ou sugerir recursos',
    feedbackPlaceholder: 'ex: Adoraria uma sugestão automática de tags...',
    feedbackThanks: 'Muito obrigado pelo seu feedback! 💖',
    privacyPolicy: 'Política de Privacidade',
    privacyDesc: 'Armazenamento de dados e segurança',
    termsOfService: 'Termos de Serviço',
    termsDesc: 'Termos de uso e licenciamento',

    accountTitle: 'CONTA',
    deleteAllData: 'Apagar Todos os Dados',
    deleteAllDataDesc: 'Limpar coleções, links e recomeçar do zero',
    confirmDeleteAll: 'Tem certeza que deseja apagar todos os dados do Tucky?',

    // Premium Modal
    unlockPremium: 'Desbloquear Premium',
    unlockPremiumSubtitle: 'Salve e organize links sem qualquer limitação',
    proV2ReadyTitle: 'Pronto para o Pro? 👑',
    proV2ReadySubtitle: 'Para quem encara salvar links como construir um segundo cérebro.',
    monthlyPlanTitle: 'Mensal',
    monthlyPlanPriceText: 'Um cafezinho com o Tucky',
    monthlyBadge: 'MAIS FLEXÍVEL',
    monthlyPriceOnly: 'R$ 16,99',
    yearlyPlanTitle: 'Anual',
    yearlyPlanPriceText: 'Morando juntos (agora é sério)',
    yearlyBadge: 'ECONOMIZE 41%',
    yearlyPriceOnly: 'R$ 119,99',
    perMonthSuffix: '/ mês',

    // Comparison Table
    freeVsProTitle: 'Free vs Pro',
    freeVsProSubtitle: 'Veja o que muda ao fazer upgrade.',
    featureColHeader: 'Recurso',
    freeColHeader: 'Grátis',
    proColHeader: '👑 Pro',
    tableRowSavedLinks: 'Links salvos',
    tableRowSavedLinksFree: '4 links / dia',
    tableRowSavedLinksPro: 'Links ilimitados',
    tableRowCollections: 'Coleções',
    tableRowCollectionsFree: '3 coleções',
    tableRowCollectionsPro: 'Coleções ilimitadas',
    tableRowFocusMode: 'Modo Foco (Deck)',
    tableRowReminders: 'Lembretes',
    tableRowShareCollections: 'Compartilhar coleções',
    tableRowTagsFilters: 'Tags & filtros',
    tableRowExportBackup: 'Exportação & backup',
    tableRowSubfolders: 'Subpastas',

    // Testimonials / Best for
    tuckiiBestForTitle: 'O Tucky é perfeito para...',
    tuckiiBestForSubtitle: 'Artigos, docs, pesquisas, ideias — guarde cada link onde você sempre encontra.',
    roleEntrepreneur: 'Empreendedor',
    quoteEntrepreneur: 'Salvo páginas de concorrentes, ideias de produto e pesquisas de mercado em segundos.',
    roleContentCreator: 'Criador de Conteúdo',
    quoteContentCreator: 'Reúno artigos, tutoriais e inspirações em um único lugar organizado.',
    roleDeveloper: 'Desenvolvedor',
    quoteDeveloper: 'Guardo documentações, repositórios do GitHub e snippets para achar na hora.',
    roleDesigner: 'Designer',
    quoteDesigner: 'Organizo referências visuais, portfólios e kits de UI sem nenhuma bagunça.',

    featureUnlimitedLinks: 'Links ilimitados',
    featureUnlimitedFolders: 'Pastas ilimitadas',
    featureAdvancedSearch: 'Busca avançada',
    featureTagsFilters: 'Tags e filtros rápidos',
    featureExportBackup: 'Exportação e backup',
    featurePrioritySupport: 'Suporte prioritário',

    keepProActive: 'Manter Tucky Pro Ativo',
    activeSubscription: 'Assinatura Tucky Pro Ativa',
    confirmSubscriptionTitle: 'Confirmar Assinatura',
    subscriptionSummary: 'Resumo da Assinatura',
    monthlyPlanName: 'Tucky Pro Mensal',
    yearlyPlanName: 'Tucky Pro Anual',
    paymentMethod: 'Forma de Pagamento',
    appStoreOrPlayBilling: 'Checkout Seguro Stripe',
    billingDisclosure: 'Cobrança recorrente. Você pode cancelar a qualquer momento nas configurações.',
    trialDisclosure: 'Pagamento processado com segurança de ponta a ponta pelo Stripe.',
    startTrialAndSubscribeBtn: 'Ir para o Checkout Seguro',
    authorizingSubscription: 'Iniciando checkout Stripe...',
    subscriptionActivated: 'Assinatura Ativada com Sucesso! 👑',
    subscriptionActivatedDesc: 'Sua assinatura do Tucky Pro está ativa! Aproveite links ilimitados, coleções sem limites e backups seguros.',
    cancelSubscription: 'Gerenciar Assinatura',
    cancelSubscriptionConfirm: 'Para alterar sua forma de pagamento ou cancelar sua assinatura, você será direcionado ao portal seguro do Stripe.',
    continueYearlyBtn: 'Continuar com Anual (R$ 119,99)',
    continueMonthlyBtn: 'Continuar por R$ 16,99 / mês',
    continueBtnPrefix: 'Continuar por',
    afterTrialText: (price: string) => `${price}/mês. Cancele quando quiser.`,
    yearlyBilledText: (price: string, perMonth: string) => `${price}/ano (${perMonth}/mês). Cancele quando quiser.`,
    switchBackFree: 'Voltar para o Plano Gratuito',
    cancelAnytime: 'Cancele a qualquer momento',
    restorePurchases: 'Restaurar Compras',
    terms: 'Termos',
    privacy: 'Privacidade',
    purchasesRestored: 'Compras restauradas com sucesso!',

    // Onboarding
    welcomeTo: 'Bem-vindo ao',
    onboardingSub1: 'Seu Gerenciador de Favoritos. Mantenha tudo organizado num só lugar.',
    onboardingSlide1Title1: 'Salve links',
    onboardingSlide1Title2: 'com 1 toque.',
    onboardingSlide1Desc: 'Compartilhe do Instagram, TikTok, X, Chrome ou de qualquer app.',
    onboardingSlide2Title1: 'Organize',
    onboardingSlide2Title2: 'do seu jeito.',
    step1Title: 'Segure para Ações',
    step1Desc: 'Pressione e segure qualquer link para abrir o menu rápido.',
    step2Title: 'Ações em Massa',
    step2Desc: 'Selecione múltiplos links para mover ou excluir de uma só vez.',
    step3Title: 'Compartilhe Rápido',
    step3Desc: 'Compartilhe coleções com qualquer pessoa com facilidade.',
    step4Title: 'Gestão de Tags',
    step4Desc: 'Organize e filtre links usando tags personalizadas.',
    getStartedBtn: 'Começar Agora',
    getStarted: 'Começar Agora',
    nextBtn: 'Próximo',
    next: 'Próximo',
    skipBtn: 'Pular',
    skip: 'Pular',
  },

  'en-US': {
    // General
    appName: 'Tucky',
    appSubtitle: 'Save Links & Bookmark Manager',
    version: 'Version 1.2.0',
    cancel: 'Cancel',
    close: 'Close',
    ok: 'OK',
    save: 'Save',
    saveChanges: 'Save changes',
    saveChangesBtn: 'Save changes',
    delete: 'Delete',
    edit: 'Edit',
    share: 'Share',
    move: 'Move',
    back: 'Back',
    select: 'Select',
    selectAll: 'Select All',
    deselectAll: 'Deselect All',
    selected: 'selected',
    loading: 'Loading...',
    loadingTitle: 'Loading title...',
    new: 'New',
    newCollection: 'New Collection',
    createNow: 'Create now',
    link: 'link',
    links: 'links',
    searchPlaceholder: 'Search...',
    clear: 'Clear',

    // Main / Dashboard
    headline1: 'Save now.',
    headline2: 'Find anytime.',
    quickSavePlaceholder: 'Paste link to quick save',
    pasteFromClipboard: 'Paste from clipboard',
    myCollections: 'My Collections',
    noCollectionsTitle: 'No Collections Yet',
    noCollectionsYet: 'No Collections Yet',
    noCollectionsDesc: 'Start organizing your links by creating your first collection.',
    noCollectionsYetDesc: 'Start organizing your links by creating your first collection.',
    unlockProBannerTitle: 'Unlock Tucky Pro',
    unlockProBannerDesc: 'Unlimited collections, tags & cloud backup',
    view: 'View',

    // Quick save & Toasts
    savedToCollection: (name: string) => `Saved to "${name}"!`,
    couldNotSaveLink: 'Could not save link, please try again.',
    noUrlTitle: 'No URL',
    noUrlMessage: 'Please enter a link to save',
    noUrlAlertTitle: 'No URL',
    noUrlAlertMessage: 'Please enter a link to save',
    linkSaved: 'Link saved to Tucky!',
    linkUpdated: 'Link updated!',
    linkDeleted: 'Link deleted!',
    pinnedToTop: 'Pinned to top 📌',
    unpinned: 'Unpinned',
    bulkDeleted: (count: number) => `Deleted ${count} links`,
    bulkMoved: (count: number, name: string) => `Moved ${count} links to "${name}"`,
    collectionDeleted: (name: string) => `Deleted "${name}"`,
    collectionUpdated: (name: string) => `Updated "${name}"`,
    collectionCreated: (name: string) => `Created collection "${name}"!`,
    sharedLink: 'Link shared!',
    copiedToClipboard: 'Link copied to clipboard!',
    sharedCollection: 'Collection shared!',
    collectionCopied: 'Collection list copied to clipboard!',
    freeLimitReachedCollections: 'Free plan limit reached! Upgrade for unlimited collections.',
    freeLimitReachedLinks: 'Free limit reached! Upgrade for unlimited links.',
    backupDownloaded: 'Backup downloaded successfully!',
    backupRestored: 'Backup restored successfully!',
    allDataCleared: 'All data has been cleared',
    welcomePro: 'Welcome to Tucky Pro! 👑',
    switchedFree: 'Switched to Free Plan',
    welcomeToast: 'Welcome to Tucky! Save your first link.',

    // Collection Detail
    searchInFolder: 'Search in folder...',
    searchInFolderEmpty: 'No links found in this folder',
    allLinksCount: (count: number) => `ALL LINKS (${count})`,
    subcollectionsCount: (count: number) => `${count} subcollections`,
    noLinksYet: 'No links yet',
    tapPlusOrShare: 'Tap + or share to save one.',
    seeHow: 'See how',
    saveLinksFromAnyApp: 'Save links from any app',
    saveLinksFromAnyAppDesc: 'On Android, sharing to Tucky opens the app so you can choose where to save.',
    howStep1: 'Open a link in Chrome, Instagram, TikTok, X, or another app.',
    howStep2: 'Tap the app’s Share button.',
    howStep3: 'Choose Tucky in the Android share menu. Scroll or open the full app list if it isn’t visible.',
    howStep3Note: 'The position can vary by device. Scroll or open the full app list if needed.',
    howStep4: 'In Tucky, choose a collection, optionally pin the link, then tap Save.',
    shareWith: 'Share with',
    done: 'Done',
    noLinksInCollection: 'No links in this collection yet',
    noLinksInCollectionDesc: 'Start organizing by adding or quick-saving links here.',
    addFirstLink: 'Add first link',
    moveLinksTitle: (count: number) => `Move ${count} Links`,
    chooseDestination: 'Choose destination collection:',
    shareCollection: 'Share Collection',
    addLinkAction: 'Add Link',
    selectLinks: 'Select Links',
    createSubcollection: 'Create Sub-collection',
    createSubcollectionIn: (name: string) => `Create sub-collection in "${name}"`,
    subcollectionsProOnly: 'Sub-collections are exclusive to Pro plan 👑',
    editCollection: 'Edit Collection',
    deleteCollection: 'Delete Collection',
    confirmDeleteCollection: (name: string) => `Delete "${name}" and all its saved links?`,
    confirmBulkDelete: (count: number) => `Delete ${count} links permanently?`,
    nothingToShareTitle: 'Nothing to share',
    nothingToShareDesc: 'This collection has no links.',
    deleteCollectionModalTitle: 'Delete collection',
    deleteCollectionModalDesc: 'Are you sure you want to delete this collection? This cannot be undone.',
    deleteUpper: 'DELETE',
    editUpper: 'EDIT',
    shareUpper: 'SHARE',

    // Hold Actions Sheet
    openInBrowser: 'Open in Browser',
    go: 'Go',
    pinToTop: 'Pin to Top',
    unpinFromTop: 'Unpin from Top',
    editTitleTags: 'Edit Title & Tags',
    moveToAnotherCollection: 'Move to Another Collection',
    deleteLink: 'Delete Link',

    // Add / Edit Collection Modal
    addCollectionTitle: 'Add new collection',
    editCollectionTitle: 'Edit collection',
    collectionNameLabel: 'NAME',
    collectionNamePlaceholder: 'e.g. Travel, Design Inspiration, Recipes...',
    collectionColorLabel: 'COLOR',
    collectionIconLabel: 'ICON',
    createCollectionBtn: 'Create collection',

    // Add / Edit Link Modal
    addLinkTitle: 'Save New Link',
    editLinkTitle: 'Edit Link',
    urlLabel: 'URL',
    titleLabel: 'Title',
    titlePlaceholder: 'Custom title...',
    collectionLabel: 'Collection',
    tagsLabel: 'Tags (type & press enter or comma)',
    tagsPlaceholder: 'e.g. video, research, recipe',
    pinToTopLabel: 'Pin to top',
    saveLinkBtn: 'Save Link to Tucky',
    saveLinkToTucky: 'Save Link to Tucky',

    // Library Search View
    searchLibraryPlaceholder: 'Find collections or links...',
    yourLibrary: 'YOUR LIBRARY',
    yourLibraryTitle: 'YOUR LIBRARY',
    collectionsTab: 'Collections',
    linksTab: 'Links',
    pinnedTab: 'Pinned',
    tagsTab: 'Tags',
    noLinksMatchFilter: 'No links match this filter',
    statCollections: 'Collections',
    statLinks: 'Links',
    statPinned: 'Pinned',
    statTags: 'Tags',
    filteringByTag: (tag: string) => `Filtering by #${tag}`,
    clearTag: 'Clear tag',
    browseByTag: 'Browse by Tag',
    collectionsHeader: (count: number) => `Collections (${count})`,
    linksHeader: (count: number) => `Links (${count})`,
    noCollectionsFound: 'No collections found',
    noLinksFound: 'No links match this search or filter',

    // Settings View
    settingsTitle: 'Settings',
    planSectionTitle: 'PLAN',
    proActive: 'PRO ACTIVE',
    freePlan: 'FREE PLAN',
    tuckyPro: 'Tucky Pro',
    tuckyFree: 'Tucky Free',
    usageFreeEveryday: 'USAGE (4 free saves everyday)',
    linksToday: 'Links today',
    upgradeForMoreArrow: 'Upgrade for more',
    linksSavedCount: 'Links saved',
    collectionsCount: 'Collections',
    unlimited: 'Unlimited',
    upgradeForMore: 'Upgrade for more',
    manageSubscription: 'Manage Subscription',
    preferencesTitle: 'PREFERENCES',
    languageRegion: 'Language & Region',
    languageRegionDesc: 'Detected from your ID / Location',
    currentLanguageName: 'English (United States) - $',
    changeLanguagePrompt: 'Switch Language & Currency',
    detectedUserId: 'User ID',
    detectedLocation: 'Detected location: United States 🇺🇸',
    hapticFeedback: 'Haptic Feedback',
    hapticDesc: 'Vibrations on saves & actions',
    reminders: 'New Link Reminders',
    remindersDesc: 'Notify to read saved articles',
    remindersEnabled: 'Reminders enabled!',
    remindersDisabled: 'Reminders disabled',
    appearanceMode: 'Appearance Mode',
    cozyPaper: 'Cozy Warm Paper',
    cleanLight: 'Clean Modern Light',
    cozyDark: 'Cozy Dark (Warm Dark)',
    cozyPink: 'Cozy Pink 🩷 (Soft Pink)',
    themeSet: (t: string) => `Theme set to ${t}`,

    yourTuckyDataTitle: 'YOUR TUCKY DATA',
    exportBackup: 'Export Backup',
    exportBackupDesc: 'Export a backup file you can save anywhere',
    restoreBackup: 'Restore from Backup',
    restoreBackupDesc: 'Restore from a Tucky backup file',

    importOtherAppsTitle: 'IMPORT FROM OTHER APPS',
    importBookmarks: 'Import Bookmarks',
    importBookmarksDesc: 'Chrome, Safari, Firefox HTML exports',
    importedBookmarksCount: (count: number) => `Imported ${count} bookmarks!`,

    supportTitle: 'SUPPORT',
    howTo: 'How To',
    howToDesc: 'Interactive gestures and quick guides',
    sendFeedback: 'Send Feedback',
    sendFeedbackDesc: 'Report an issue or suggest a feature',
    feedbackPlaceholder: 'e.g. I would love an automatic tag suggester...',
    feedbackThanks: 'Thank you for your feedback! 💖',
    privacyPolicy: 'Privacy Policy',
    privacyDesc: 'Data storage and security',
    termsOfService: 'Terms of Service',
    termsDesc: 'Usage terms and licensing',

    accountTitle: 'ACCOUNT',
    deleteAllData: 'Delete All Data',
    deleteAllDataDesc: 'Erase collections, links and start fresh',
    confirmDeleteAll: 'Are you sure you want to erase all data in Tucky?',

    // Premium Modal
    unlockPremium: 'Unlock Premium',
    unlockPremiumSubtitle: 'Save and organize links without limitations',
    proV2ReadyTitle: 'Ready for Pro? 👑',
    proV2ReadySubtitle: 'For those who treat bookmarking like building a second brain.',
    monthlyPlanTitle: 'Monthly',
    monthlyPlanPriceText: 'A coffee date with Tucky',
    monthlyBadge: 'MOST FLEXIBLE',
    monthlyPriceOnly: '$13.99',
    yearlyPlanTitle: 'Yearly',
    yearlyPlanPriceText: "Moving in together (we're serious now)",
    yearlyBadge: 'SAVE 29%',
    yearlyPriceOnly: '$119.99',
    perMonthSuffix: '/ month',

    // Comparison Table
    freeVsProTitle: 'Free vs Pro',
    freeVsProSubtitle: 'See what changes when you upgrade.',
    featureColHeader: 'Feature',
    freeColHeader: 'Free',
    proColHeader: '👑 Pro',
    tableRowSavedLinks: 'Saved links',
    tableRowSavedLinksFree: '4 links / day',
    tableRowSavedLinksPro: 'Unlimited links',
    tableRowCollections: 'Collections',
    tableRowCollectionsFree: '3 collections',
    tableRowCollectionsPro: 'Unlimited collections',
    tableRowFocusMode: 'Focus Mode',
    tableRowReminders: 'Reminders',
    tableRowShareCollections: 'Share collections',
    tableRowTagsFilters: 'Tags & filters',
    tableRowExportBackup: 'Export & backup',
    tableRowSubfolders: 'Subfolders',

    // Testimonials / Best for
    tuckiiBestForTitle: 'Tucky is best for...',
    tuckiiBestForSubtitle: 'Articles, docs, research, ideas — keep every link tucked where you can find it.',
    roleEntrepreneur: 'Entrepreneur',
    quoteEntrepreneur: 'Save competitor pages, product ideas, and market research in seconds.',
    roleContentCreator: 'Content Creator',
    quoteContentCreator: 'Collect articles, tutorials, and inspiration in one organized place.',
    roleDeveloper: 'Developer',
    quoteDeveloper: 'Save docs, GitHub repos, and Stack Overflow answers to find instantly later.',
    roleDesigner: 'Designer',
    quoteDesigner: 'Organize visual inspiration, portfolios, and UI kits without clutter.',

    featureUnlimitedLinks: 'Unlimited links',
    featureUnlimitedFolders: 'Unlimited folders',
    featureAdvancedSearch: 'Advanced search',
    featureTagsFilters: 'Tags & custom filters',
    featureExportBackup: 'Export & backup',
    featurePrioritySupport: 'Priority support',

    keepProActive: 'Keep Tucky Pro Active',
    activeSubscription: 'Active Tucky Pro Subscription',
    confirmSubscriptionTitle: 'Confirm Subscription',
    subscriptionSummary: 'Subscription Summary',
    monthlyPlanName: 'Tucky Pro Monthly',
    yearlyPlanName: 'Tucky Pro Yearly',
    paymentMethod: 'Payment Method',
    appStoreOrPlayBilling: 'Stripe Secure Checkout',
    billingDisclosure: 'Recurring billing. Cancel anytime in your account settings.',
    trialDisclosure: 'Payments processed with end-to-end encryption by Stripe.',
    startTrialAndSubscribeBtn: 'Proceed to Secure Checkout',
    authorizingSubscription: 'Initiating Stripe checkout...',
    subscriptionActivated: 'Subscription Activated Successfully! 👑',
    subscriptionActivatedDesc: 'Your Tucky Pro subscription is now active! Enjoy unlimited links, unlimited collections, and secure backups.',
    cancelSubscription: 'Manage Subscription',
    cancelSubscriptionConfirm: 'To update your payment method or cancel your subscription, you will be redirected to the secure Stripe portal.',
    continueYearlyBtn: 'Continue with Yearly ($119.99)',
    continueMonthlyBtn: 'Continue for $13.99 / month',
    continueBtnPrefix: 'Continue for',
    afterTrialText: (price: string) => `${price}/month. Cancel anytime.`,
    yearlyBilledText: (price: string, perMonth: string) => `${price}/year (${perMonth}/month). Cancel anytime.`,
    switchBackFree: 'Switch back to Free Plan',
    cancelAnytime: 'Cancel anytime',
    restorePurchases: 'Restore Purchases',
    terms: 'Terms',
    privacy: 'Privacy',
    purchasesRestored: 'Purchases restored!',

    // Onboarding
    welcomeTo: 'Welcome to',
    onboardingSub1: 'Your Bookmark Manager. Keep everything organized in one place.',
    onboardingSlide1Title1: 'Save links',
    onboardingSlide1Title2: 'in 1 tap.',
    onboardingSlide1Desc: 'Share from Instagram, TikTok, X, Chrome, or anywhere else.',
    onboardingSlide2Title1: 'Organize',
    onboardingSlide2Title2: 'your way.',
    step1Title: 'Hold for Actions',
    step1Desc: 'Long press any link to reveal quick actions.',
    step2Title: 'Bulk Actions',
    step2Desc: 'Select multiple links to move, share, or delete at once.',
    step3Title: 'Share Instantly',
    step3Desc: 'Share collections with anyone in a tap.',
    step4Title: 'Tag Management',
    step4Desc: 'Organize and filter with custom tags.',
    getStartedBtn: 'Get Started',
    getStarted: 'Get Started',
    nextBtn: 'Next',
    next: 'Next',
    skipBtn: 'Skip',
    skip: 'Skip',
  },
};

/**
 * Detect user locale, country and generate/retrieve user profile ID
 */
export function detectUserLocaleAndProfile(): UserProfile {
  // Check if already stored in localStorage
  if (typeof localStorage !== 'undefined') {
    const savedProfile = localStorage.getItem('tucky_user_profile');
    if (savedProfile) {
      try {
        const parsed = JSON.parse(savedProfile);
        if (parsed.locale && (parsed.locale === 'pt-BR' || parsed.locale === 'en-US')) {
          return parsed;
        }
      } catch {}
    }
  }

  // Detect location from browser language & timezone
  let detectedLocale: AppLocale = 'en-US';
  let detectedCountry: 'BR' | 'US' = 'US';

  try {
    if (typeof navigator !== 'undefined') {
      const navLangs = navigator.languages || [navigator.language || 'en-US'];
      const isPortuguese = navLangs.some(
        (lang) => lang.toLowerCase().startsWith('pt') || lang.toLowerCase().includes('br')
      );

      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      const isBrazilTz =
        tz.includes('Sao_Paulo') ||
        tz.includes('Fortaleza') ||
        tz.includes('Manaus') ||
        tz.includes('Recife') ||
        tz.includes('Belem') ||
        tz.includes('Cuiaba') ||
        tz.includes('Bahia') ||
        tz.includes('Maceio') ||
        tz.includes('Noronha') ||
        tz.includes('Porto_Velho') ||
        tz.includes('Rio_Branco') ||
        tz.includes('Campo_Grande') ||
        tz.toLowerCase().includes('brazil');

      if (isPortuguese || isBrazilTz) {
        detectedLocale = 'pt-BR';
        detectedCountry = 'BR';
      }
    }
  } catch (e) {
    // Default to en-US
  }

  // Create unique user ID based on detected country
  const randomHex = Math.random().toString(36).substring(2, 8);
  const countryCode = detectedCountry.toLowerCase();
  const userId = `usr_${countryCode}_${randomHex}`;

  const profile: UserProfile = {
    id: userId,
    country: detectedCountry,
    locale: detectedLocale,
    currency: detectedCountry === 'BR' ? 'BRL' : 'USD',
  };

  localStorage.setItem('tucky_user_profile', JSON.stringify(profile));
  return profile;
}

/**
 * Updates user profile and switches locale & currency based on country
 */
export function updateUserProfileLocale(
  currentProfile: UserProfile,
  newLocale: AppLocale
): UserProfile {
  const newCountry: 'BR' | 'US' = newLocale === 'pt-BR' ? 'BR' : 'US';
  const newCurrency: 'BRL' | 'USD' = newLocale === 'pt-BR' ? 'BRL' : 'USD';

  // Keep random suffix or generate
  const parts = currentProfile.id.split('_');
  const suffix = parts.length >= 3 ? parts.slice(2).join('_') : Math.random().toString(36).substring(2, 8);
  const newUserId = `usr_${newCountry.toLowerCase()}_${suffix}`;

  const updated: UserProfile = {
    id: newUserId,
    country: newCountry,
    locale: newLocale,
    currency: newCurrency,
  };

  localStorage.setItem('tucky_user_profile', JSON.stringify(updated));
  return updated;
}
