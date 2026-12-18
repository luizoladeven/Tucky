import type { CSSProperties } from "react";
import {
  Boxes,
  FolderOpen,
  Lightbulb,
  Share2,
  Layers,
  Search,
  MessageCircle,
  Globe,
  Mail,
  Smartphone,
} from "lucide-react";

/* ---------------------------------------------------------------------- */
/*  TOKENS                                                                 */
/* ---------------------------------------------------------------------- */

export const C = {
  cream: "var(--landing-cream)",
  surface: "var(--landing-surface)",
  yellow: "var(--landing-accent)",
  accentText: "var(--landing-accent-text)",
  proHighlight: "var(--landing-pro-highlight)",
  pink: "var(--landing-pink)",
  blue: "#4E82FF",
  purple: "#7448F5",
  green: "#35C96B",
  black: "var(--landing-ink)",
};

export const FONT_HEAD = "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif";
export const FONT_HAND = "'Caveat', cursive";

export function brutal(bg = "var(--landing-surface)", radius = 24, shadow = C.black): CSSProperties {
  return {
    background: bg,
    border: `3.5px solid ${C.black}`,
    borderRadius: `${radius}px`,
    boxShadow: `4px 4px 0px ${shadow}`,
    "--tucky-shadow": shadow,
  } as CSSProperties;
}

export function brutalFlat(bg = "var(--landing-surface)", radius = 20): CSSProperties {
  return {
    background: bg,
    border: `3.5px solid ${C.black}`,
    borderRadius: `${radius}px`,
  } as CSSProperties;
}

/* ---------------------------------------------------------------------- */
/*  STRINGS (PT-BR / EN)                                                   */
/* ---------------------------------------------------------------------- */

export const STRINGS = {
  pt: {
    nav: {
      inicio: "Início", sobre: "Sobre", blog: "Blog",
      transparencia: "Transparência", privacidade: "Privacidade",
      termos: "Termos", suporte: "Suporte",
    },
    topbar: "●  TUCKY PARA iOS & ANDROID   •   NUVEM PRIVADA CRIPTOGRAFADA   •   PRIVACIDADE ABSOLUTA   ",
    ctaTooltip: "Crie sua nuvem privada em 5 segundos - Grátis",
    heroCtaPrimary: "Começar Grátis",
    heroBadge: "Novo — sua nuvem privada de links",
    heroTitle: ["Salve agora.", "Encontre na hora que precisar."],
    heroSub: "O Tucky reúne links, posts e vídeos de qualquer app em uma única nuvem privada criptografada, com busca instantânea e sync entre todos os seus aparelhos.",
    heroMicrocopy: ["Nuvem Privada", "Login seguro", "Zero rastreamento"],
    heroAnnotation: "seus links, organizados",
    appBadges: { storeTop: "Baixe na", storeBottom: "App Store", playTop: "Disponível no", playBottom: "Google Play" },
    problemsTitle: "Salvar não é o problema. Achar é.",
    problems: [
      { title: "Espalhado", text: "Um link no WhatsApp, outro nos favoritos do navegador, outro só na sua memória. Nada mora no mesmo lugar." },
      { title: "Enterrado", text: "Você sabe que salvou. Só não sabe onde — e rolar o feed de novo não é achar, é procurar de novo." },
      { title: "A ideia some", text: "Você lembra da ideia, não de onde salvou. E sem busca de verdade, a ideia boa vira só mais uma aba fechada." },
    ],
    solutionTitle: "Uma só casa. Uma só busca.",
    solutionSub: "Tudo o que você salva vive em um lugar só, sempre sincronizado e sempre pesquisável.",
    stepsTitle: "Do compartilhar ao encontrar, em 3 passos.",
    steps: [
      { title: "Compartilhe de qualquer app", text: "TikTok, Instagram, YouTube, Chrome — use o share sheet do seu celular e o link cai direto na sua biblioteca." },
      { title: "Organize sem burocracia", text: "Seleção em lote: marque vários links de uma vez, mova pra coleção certa ou apague sem clicar item por item." },
      { title: "Ache em 2 segundos", text: "Busca instantânea por título, conteúdo ou coleção. Se você salvou, o Tucky acha — na hora." },
    ],
    stepsCta: "Começar a usar o Tucky grátis",
    contrastTitle: "Criado para arrumar onde os outros complicam.",
    contrast: [
      { q: "Mais uma conta pra lembrar senha? 😩", a: "Só e-mail e senha, criado em 5 segundos — sem burocracia." },
      { q: "Vou ter que limpar link por link?", a: "Seleção em lote: marque vários, mova ou apague de uma vez." },
      { q: "E os links que eu já salvei no Pocket?", a: "Importa tudo via HTML, CSV ou JSON — sem perder nada." },
      { q: "Para onde vão os meus dados?", a: "Para sua nuvem privada, criptografada ponta-a-ponta. Nem nós lemos. Exporte em JSON/HTML quando quiser e apague com 1 clique." },
    ],
    playground: {
      title: "Testa você mesmo.",
      sub: "Cole um link aí embaixo e veja como fica na sua biblioteca.",
      placeholder: "Ou cole uma URL aqui...",
      saveBtn: "Salvar",
      usageLabel: "Uso diário",
      usageUnit: "saves grátis",
      limitPrefix: "Limite diário atingido.",
      limitBold: "Vire Pro",
      limitSuffix: "pra salvar sem limite.",
      renewMsg: "Renova à meia-noite.",
      linkKind: "Link",
      newLabel: "NOVO",
      seedSaves: [
        { title: "Como funciona criptografia ponta-a-ponta", kind: "Artigo" },
        { title: "Tutorial rápido: organizando com coleções", kind: "Vídeo" },
      ],
    },
    bannerTitle: ["Guarde qualquer ideia.", "Encontre quando quiser."],
    socialProof: {
      eyebrow: "Confiança",
      title: "Feito pra durar, com privacidade absoluta.",
      featureHighlight: "Sua biblioteca é sua. Sincronizada instantaneamente no celular e no computador com criptografia ponta a ponta.",
      trust: [
        { icon: "lock", text: "Criptografia ponta-a-ponta" },
        { icon: "shield", text: "Zero anúncios e rastreamento" },
        { icon: "globe", text: "iPhone e Android" },
      ],
      ratingFallback: "Novo na App Store e no Google Play",
    },
    pricing: {
      eyebrow: "Planos",
      title: "Comece grátis. Vire Pro quando fizer sentido.",
      sub: "Sem pegadinha: o grátis já resolve o dia a dia. O Pro é só pra quem quer mais espaço.",
      toggleMonthly: "Mensal",
      toggleYearly: "Anual",
      savingsBadge: "Economize 24%",
      free: {
        name: "Grátis",
        price: "R$ 0",
        period: "para sempre",
        cta: "Começar grátis",
        features: ["4 saves por dia", "Criptografia ponta-a-ponta", "Busca instantânea", "Exportar tudo quando quiser"],
      },
      pro: {
        name: "Tucky Pro",
        badge: "Mais Popular",
        priceMonthly: "R$ 16,99",
        priceYearly: "R$ 154,99",
        periodMonthly: "/mês",
        periodYearly: "/ano",
        yearlyNote: "ou R$ 154,99 no plano anual (R$ 12,92/mês)",
        cta: "Virar Pro",
        features: ["Saves sem limite", "Coleções ilimitadas", "Tudo do plano grátis", "Cancele quando quiser"],
      },
      downsell: {
        title: "Experimente o Tucky Pro",
        body: "Por apenas R$ 16,99/mês (ou no plano anual com desconto), você tem saves sem limite e coleções ilimitadas em todos os seus aparelhos.",
        ctaPro: "Quero o Tucky Pro",
        ctaFree: "Continuar grátis por enquanto",
      },
    },
    faqTitle: "Perguntas frequentes",
    faq: [
      { q: "É grátis?", a: "Sim! 4 saves por dia são grátis para sempre. Coleções ilimitadas e saves sem limite fazem parte do Tucky Pro, por R$ 16,99/mês ou R$ 154,99/ano." },
      { q: "Preciso de conta?", a: "Sim. Você cria uma conta com e-mail e senha para ter sua nuvem privada e sincronizar entre iPhone e Android." },
      { q: "Onde ficam os meus links salvos?", a: "Na sua nuvem privada, criptografada ponta a ponta — não no localStorage do navegador. O sync acontece na hora, em todos os aparelhos." },
      { q: "Funciona offline?", a: "Sim. O Tucky guarda um cache inteligente no aparelho e sincroniza automaticamente assim que a conexão voltar." },
      { q: "Funciona com TikTok, Instagram e YouTube?", a: "Sim, direto do share sheet do app: um toque e o link entra na sua biblioteca, já com miniatura e título." },
      { q: "Estou saindo do Pocket, dá pra migrar?", a: "Dá sim. Importe sua biblioteca inteira via HTML, CSV ou JSON, sem perder nenhum link." },
      { q: "Posso exportar os meus dados?", a: "Sempre. Exporte tudo em JSON ou HTML quando quiser, e apague sua conta com um clique." },
    ],
    guidesTitle: "Guias úteis",
    guidesSeeAll: "Ver todos os guias",
    guides: [
      { category: "Alternativas ao Pocket", title: "Saindo do Pocket: um guia rápido de migração", postId: "saindo-do-pocket" },
      { category: "Privacidade", title: "Por que criptografia ponta-a-ponta importa até para uma lista de links", postId: "criptografia-links" },
      { category: "Como organizar", title: "Organizar sem virar um segundo trabalho", postId: "organizar-sem-trabalho" },
    ],
    blogEyebrow: "Blog",
    blogTitle: "Notas sobre privacidade, produto e organização.",
    blogReadMore: "Ler artigo",
    blogBack: "← Voltar para o blog",
    blogPosts: [
      {
        id: "criptografia-links",
        date: "3 mar 2026",
        title: "Por que criptografia ponta-a-ponta importa até para uma lista de links",
        excerpt: "Parece exagero cifrar uma lista de favoritos — até você pensar no que ela revela sobre você.",
        body: `Uma lista de links parece o tipo de dado mais inofensivo que existe. Não é um extrato bancário, não é uma conversa. É só... uma lista. Mas pare pra pensar no que ela realmente contém: os artigos que você pesquisou às 2h da manhã, os vídeos que guardou pra "ver depois", os posts sobre um problema de saúde, uma vaga de emprego, um relacionamento. Junte o suficiente desses links e você tem, sem querer, um mapa bem detalhado de alguém.

É por isso que tratamos sua biblioteca como tratamos qualquer dado sensível: com criptografia ponta-a-ponta. Na prática, isso significa que o conteúdo é cifrado no seu aparelho antes de sair dele. O que chega aos nossos servidores é texto cifrado — não o link em si, não o título, não a miniatura. Nós não temos a chave. Só você tem.

Isso muda algumas coisas na engenharia. Buscar dentro de dados cifrados é mais difícil do que buscar em texto plano, então tivemos que pensar em como fazer isso sem abrir mão da criptografia — e sem abrir mão da busca instantânea que é o motivo de você usar o Tucky. Preferimos gastar esse esforço de engenharia a pedir que você confie cegamente em uma política de privacidade.

A conclusão simples é essa: privacidade não devia ser um recurso premium escondido nas configurações. Devia ser a arquitetura padrão. Uma lista de links guarda mais sobre você do que parece — e por isso ela merece o mesmo cuidado que qualquer outro dado seu.`,
      },
      {
        id: "organizar-sem-trabalho",
        date: "18 mar 2026",
        title: "Organizar sem virar um segundo trabalho: como pensamos as coleções do Tucky",
        excerpt: "A maioria dos gerenciadores de links pede que você vire bibliotecário. O Tucky não pede isso.",
        body: `Testamos várias versões do Tucky antes de chegar no sistema de coleções que existe hoje, e quase todas erravam no mesmo lugar: pediam demais de quem só queria salvar um link rápido. Tags obrigatórias, pastas aninhadas em quatro níveis, categorização no momento de salvar. O resultado é sempre o mesmo — as pessoas param de organizar e a ferramenta vira uma pilha.

A decisão que mudou tudo foi separar "salvar" de "organizar" em dois momentos diferentes. Salvar precisa ser instantâneo: você está no meio de um vídeo, de um post, de uma leitura, e não quer parar pra pensar em taxonomia. Por isso o save rápido no Tucky não pede nada — cai numa caixa de entrada e pronto.

Organizar acontece depois, em lote, quando você já tem uma pilha de coisas pra arrumar — geralmente um domingo à noite ou uma pausa no trabalho. É aí que a seleção múltipla entra: você marca vários links de uma vez e move todos pra coleção certa em um gesto. Sem abrir item por item, sem burocracia.

Coleções no Tucky também não têm hierarquia forçada. Você pode ter "Learning & Research" e "Coffee & Chill Spots" lado a lado, sem que um precise ser subpasta do outro. A ideia é que a estrutura reflita como você realmente pensa sobre as coisas que salva — não como um sistema de arquivos acha que você deveria pensar.`,
      },
      {
        id: "saindo-do-pocket",
        date: "2 abr 2026",
        title: "Saindo do Pocket: um guia rápido de migração",
        excerpt: "Sua biblioteca inteira, sem perder um link — em três passos.",
        body: `Se você está lendo isso, provavelmente já sabe que o Pocket está com os dias contados e está procurando pra onde levar sua biblioteca. A boa notícia é que migrar pro Tucky leva menos de cinco minutos e você não perde nada pelo caminho — nem os links, nem a organização que já tinha.

Primeiro passo: exporte sua biblioteca do Pocket. A própria ferramenta permite baixar tudo em HTML ou CSV nas configurações de conta — geralmente na seção de exportação de dados.

Segundo passo: abra o Tucky, vá em Configurações → Importar e escolha o arquivo que você acabou de baixar. O Tucky reconhece automaticamente os formatos HTML, CSV e JSON, então não importa qual opção o Pocket te deu.

Terceiro passo: revise. A importação recria os links com título e, quando disponível, tags viram sugestões de coleção. Vale uma passada rápida pra confirmar se tudo caiu no lugar certo, mas na prática a maior parte do trabalho de organização já vem pronta.

Depois de migrado, tudo passa a viver na sua nuvem privada, criptografada ponta-a-ponta — e você pode, a qualquer momento, exportar de novo em JSON ou HTML. Migrar pra cá não é um caminho sem volta: seus dados continuam seus, sempre.`,
      },
    ],
    pages: {
      sobre: {
        eyebrow: "Sobre o Tucky",
        title: "Um lar privado para tudo que você salva.",
        sub: "O Tucky nasceu de um incômodo simples: por que salvar algo online significa entregar esse dado pra alguém ler?",
        founderLine: "Por Luiz — mais conhecido como Sheylon, criador do Tucky",
        quote: "Oi, eu sou o Luiz. Construí o Tucky depois de perder o mesmo link importante pela enésima vez. Essa é a versão curta de por que ele existe e no que eu acredito.",
        sections: [
          {
            n: "1",
            title: "Por que eu criei o Tucky",
            paragraphs: [
              "Sou do tipo que salva tudo: artigos, receitas, vídeos, posts, uma vaga de emprego, aquele restaurante que alguém mencionou de passagem. Por anos revezei entre favoritos do navegador, print de tela e uma lista mental que nunca batia com a realidade. O problema nunca foi salvar — era achar de novo, sem virar um arquivo morto que ninguém nunca mais abre.",
              "O estopim foi perceber que eu estava confiando minha vida inteira — em links — a ferramentas que não eram claras sobre o que faziam com esse dado. Uma lista de links parece inofensiva, até você pensar no tanto que ela revela sobre você. Decidi construir o app que eu mesmo precisava: rápido pra salvar, fácil pra organizar, e de verdade privado.",
            ],
          },
          {
            n: "2",
            title: "O que é o Tucky",
            paragraphs: [
              "O Tucky é a sua nuvem privada de links. Você salva de qualquer app pelo compartilhamento do celular, organiza em coleções sem burocracia e encontra tudo de novo com busca instantânea — sincronizado entre iPhone e Android, criptografado ponta a ponta.",
              "É grátis para o uso do dia a dia (4 saves por dia, para sempre), com um Tucky Pro opcional pra quem quer coleções e saves sem limite. Tento ser honesto sobre isso: o plano grátis é genuinamente usável todo dia, e o Pro existe pra quando você crescer — não é um cadeado na frente do básico.",
            ],
          },
          {
            n: "3",
            title: "No que eu acredito",
            bullets: [
              { title: "Privacidade não é feature premium.", text: "Sua biblioteca é cifrada no seu aparelho antes de sair dele. Nós não lemos, não analisamos, não vendemos." },
              { title: "Organizar não devia virar um segundo trabalho.", text: "Seleção em lote, coleções sem hierarquia forçada e uma interface rápida — as coisas que toda outra ferramenta me fez brigar pra ter." },
              { title: "Honesto por padrão.", text: "Sem review fake, sem dark pattern, sem fingir que o grátis faz tudo. Só uma ferramenta que eu mesmo uso todo dia." },
            ],
          },
          {
            n: "4",
            title: "Quem está por trás",
            paragraphs: [
              "O Tucky é feito por mim, Luiz — também conhecido como Sheylon —, um maker indie tocando isso sozinho. Se você tem um feedback, encontrou uma quina mal lixada ou quer que o Tucky resolva algo bem específico pra você, eu leio cada mensagem em suporte@tucky.app.",
            ],
          },
        ],
      },
      transparencia: {
        eyebrow: "Transparência",
        title: "Como criptografamos os seus dados.",
        sub: "Sem jargão escondido em letra miúda — aqui está exatamente como sua biblioteca fica protegida.",
        blocks: [
          { title: "Criptografia ponta-a-ponta", text: "Cada link, título e miniatura é cifrado no seu próprio aparelho antes de qualquer coisa ser enviada aos nossos servidores. O que trafega e o que fica armazenado é sempre texto cifrado." },
          { title: "Zero-conhecimento", text: "A chave usada para cifrar sua biblioteca é derivada da sua conta e nunca sai do seu controle. Isso significa que, tecnicamente, não temos como ler o conteúdo que você salva — mesmo que quiséssemos." },
          { title: "Sync seguro entre aparelhos", text: "Quando você salva algo no iPhone e abre no Android, a sincronização acontece por um canal cifrado, e o dado só é decifrado localmente, no aparelho que está com a sessão aberta." },
          { title: "Exportação e exclusão a qualquer momento", text: "Você pode exportar sua biblioteca inteira em JSON ou HTML quando quiser, e excluir sua conta — junto com todos os dados cifrados associados a ela — com um único clique." },
        ],
      },
      privacidade: {
        eyebrow: "Política de Privacidade",
        title: "Privacidade",
        sub: "Última atualização: março de 2026.",
        blocks: [
          { title: "Quais dados coletamos", text: "Coletamos apenas o necessário para autenticação (e-mail e senha) e para sincronizar sua biblioteca cifrada entre os seus aparelhos. O conteúdo dos links salvos é cifrado ponta-a-ponta e não é acessível por nós." },
          { title: "Como usamos os dados", text: "Usamos os dados de conta exclusivamente para operar o serviço: autenticar seu login, sincronizar sua biblioteca e processar pagamentos de assinatura, quando aplicável." },
          { title: "Compartilhamento com terceiros", text: "Não vendemos, alugamos ou compartilhamos seus dados com terceiros para fins de publicidade. Processadores de pagamento recebem apenas o necessário para concluir a cobrança." },
          { title: "Seus direitos (LGPD)", text: "Você pode solicitar acesso, correção, portabilidade ou exclusão dos seus dados a qualquer momento, diretamente pelo app ou pelo contato abaixo." },
          { title: "Contato", text: "Dúvidas sobre privacidade podem ser enviadas para privacidade@tucky.app." },
        ],
      },
      termos: {
        eyebrow: "Termos de Uso",
        title: "Termos",
        sub: "Última atualização: março de 2026.",
        blocks: [
          { title: "Aceitação dos termos", text: "Ao criar uma conta no Tucky, você concorda com estes termos de uso e com a nossa política de privacidade." },
          { title: "Conta e responsabilidades", text: "Você é responsável por manter seu e-mail e senha em segurança. Como sua biblioteca é cifrada ponta-a-ponta, não temos como recuperar dados de contas sem acesso à conta original." },
          { title: "Plano gratuito e Tucky Pro", text: "O plano gratuito permite até 4 saves por dia. O Tucky Pro remove esse limite e libera coleções ilimitadas, por R$ 16,99/mês ou R$ 154,99/ano, com renovação automática até que seja cancelado." },
          { title: "Cancelamento", text: "Você pode cancelar sua assinatura Pro a qualquer momento; o acesso aos recursos Pro continua até o fim do período já pago." },
          { title: "Limitação de responsabilidade", text: "O Tucky é fornecido \"como está\". Não nos responsabilizamos por conteúdo de terceiros acessível pelos links que você salva." },
          { title: "Alterações nestes termos", text: "Podemos atualizar estes termos periodicamente. Mudanças relevantes serão comunicadas dentro do app." },
        ],
      },
      suporte: {
        eyebrow: "Suporte",
        title: "Podemos ajudar.",
        sub: "Responde um humano, não um robô — geralmente em até 1 dia útil.",
        placeholders: { nome: "Seu nome", email: "Seu e-mail", msg: "Como podemos ajudar?" },
        sendBtn: "Enviar mensagem",
        sentMsg: "Mensagem enviada! A gente responde no seu e-mail.",
        emailPrompt: "Prefere e-mail direto? Escreva para",
        emailAddr: "suporte@tucky.app",
      },
    },
    footerCopyright: "© 2026 Tucky. Todos os direitos reservados.",
  },

  en: {
    nav: {
      inicio: "Home", sobre: "About", blog: "Blog",
      transparencia: "Transparency", privacidade: "Privacy",
      termos: "Terms", suporte: "Support",
    },
    topbar: "●  TUCKY FOR iOS & ANDROID   •   PRIVATE ENCRYPTED CLOUD   •   ABSOLUTE PRIVACY   ",
    ctaTooltip: "Create your private cloud in 5 seconds - Free",
    heroCtaPrimary: "Start for Free",
    heroBadge: "New — your private cloud for links",
    heroTitle: ["Save it now.", "Find it the moment you need it."],
    heroSub: "Tucky brings links, posts, and videos from any app into one private, encrypted cloud, with instant search and sync across all your devices.",
    heroMicrocopy: ["Private Cloud", "Secure Login", "Zero Tracking"],
    heroAnnotation: "your links, sorted",
    appBadges: { storeTop: "Download on the", storeBottom: "App Store", playTop: "Get it on", playBottom: "Google Play" },
    problemsTitle: "Saving isn't the problem. Finding is.",
    problems: [
      { title: "Scattered", text: "One link in WhatsApp, another in browser bookmarks, another only in your memory. Nothing lives in the same place." },
      { title: "Buried", text: "You know you saved it. You just don't know where — and scrolling the feed again isn't finding, it's searching all over." },
      { title: "The idea fades", text: "You remember the idea, not where you saved it. And without real search, a good idea becomes just another closed tab." },
    ],
    solutionTitle: "One home. One search.",
    solutionSub: "Everything you save lives in a single place, always synced and always searchable.",
    stepsTitle: "From sharing to finding, in 3 steps.",
    steps: [
      { title: "Share from any app", text: "TikTok, Instagram, YouTube, Chrome — use your phone's share sheet and the link lands straight in your library." },
      { title: "Organize without the hassle", text: "Bulk selection: mark several links at once, move them to the right collection, or delete them without tapping one by one." },
      { title: "Find it in 2 seconds", text: "Instant search by title, content, or collection. If you saved it, Tucky finds it — right away." },
    ],
    stepsCta: "Start using Tucky for free",
    contrastTitle: "Built to fix what everyone else complicates.",
    contrast: [
      { q: "One more password to remember? 😩", a: "Just email and password, set up in 5 seconds — no hassle." },
      { q: "Am I going to clean up link by link?", a: "Bulk selection: mark several, move or delete them all at once." },
      { q: "What about the links I already saved in Pocket?", a: "Import everything via HTML, CSV, or JSON — nothing gets lost." },
      { q: "Where does my data go?", a: "To your private cloud, encrypted end-to-end. Not even we can read it. Export to JSON/HTML anytime and delete it with 1 click." },
    ],
    playground: {
      title: "Try it yourself.",
      sub: "Paste a link below and see how it looks in your library.",
      placeholder: "Or paste a URL here...",
      saveBtn: "Save",
      usageLabel: "Daily usage",
      usageUnit: "free saves",
      limitPrefix: "Daily limit reached.",
      limitBold: "Go Pro",
      limitSuffix: "to save without limits.",
      renewMsg: "Resets at midnight.",
      linkKind: "Link",
      newLabel: "NEW",
      seedSaves: [
        { title: "How end-to-end encryption works", kind: "Article" },
        { title: "Quick tutorial: organizing with collections", kind: "Video" },
      ],
    },
    bannerTitle: ["Keep any idea.", "Find it whenever you want."],
    socialProof: {
      eyebrow: "Trust",
      title: "Built to last, with absolute privacy.",
      featureHighlight: "Your library is yours alone. Instantly synced across phone and desktop with end-to-end encryption.",
      trust: [
        { icon: "lock", text: "End-to-end encryption" },
        { icon: "shield", text: "Zero ads, zero tracking" },
        { icon: "globe", text: "iPhone and Android" },
      ],
      ratingFallback: "New on the App Store and Google Play",
    },
    pricing: {
      eyebrow: "Plans",
      title: "Start free. Go Pro when it makes sense.",
      sub: "No catch: the free plan already handles everyday use. Pro is just for people who want more room.",
      toggleMonthly: "Monthly",
      toggleYearly: "Yearly",
      savingsBadge: "Save 14%",
      free: {
        name: "Free",
        price: "$0",
        period: "forever",
        cta: "Start for free",
        features: ["4 saves a day", "End-to-end encryption", "Instant search", "Export everything, anytime"],
      },
      pro: {
        name: "Tucky Pro",
        badge: "Most Popular",
        priceMonthly: "$13.99",
        priceYearly: "$154.99",
        periodMonthly: "/mo",
        periodYearly: "/yr",
        yearlyNote: "or $154.99 on the annual plan ($12.92/mo)",
        cta: "Go Pro",
        features: ["Unlimited saves", "Unlimited collections", "Everything in Free", "Cancel anytime"],
      },
      downsell: {
        title: "Try Tucky Pro",
        body: "For just $13.99/mo (or save with the yearly plan), get unlimited saves and collections across all your devices.",
        ctaPro: "Get Tucky Pro",
        ctaFree: "Stay on Free for now",
      },
    },
    faqTitle: "Frequently asked questions",
    faq: [
      { q: "Is it free?", a: "Yes! 4 saves a day are free forever. Unlimited collections and unlimited saves are part of Tucky Pro, for $13.99/mo or $154.99/yr." },
      { q: "Do I need an account?", a: "Yes. You create an account with email and password to get your private cloud and sync between iPhone and Android." },
      { q: "Where are my saved links stored?", a: "In your private cloud, encrypted end-to-end — not in your browser's localStorage. Sync happens instantly, on every device." },
      { q: "Does it work offline?", a: "Yes. Tucky keeps a smart cache on your device and syncs automatically as soon as you're back online." },
      { q: "Does it work with TikTok, Instagram, and YouTube?", a: "Yes, straight from the app's share sheet: one tap and the link lands in your library, with a thumbnail and title already attached." },
      { q: "I'm leaving Pocket, can I migrate?", a: "You can. Import your entire library via HTML, CSV, or JSON without losing a single link." },
      { q: "Can I export my data?", a: "Always. Export everything to JSON or HTML whenever you want, and delete your account with one click." },
    ],
    guidesTitle: "Helpful guides",
    guidesSeeAll: "See all guides",
    guides: [
      { category: "Pocket alternatives", title: "Leaving Pocket: a quick migration guide", postId: "saindo-do-pocket" },
      { category: "Privacy", title: "Why end-to-end encryption matters even for a list of links", postId: "criptografia-links" },
      { category: "How to organize", title: "Organizing without it becoming a second job", postId: "organizar-sem-trabalho" },
    ],
    blogEyebrow: "Blog",
    blogTitle: "Notes on privacy, product, and organizing.",
    blogReadMore: "Read article",
    blogBack: "← Back to blog",
    blogPosts: [
      {
        id: "criptografia-links",
        date: "Mar 3, 2026",
        title: "Why end-to-end encryption matters even for a list of links",
        excerpt: "It sounds like overkill to encrypt a list of bookmarks — until you think about what it actually reveals about you.",
        body: `A list of links looks like the most harmless kind of data there is. It's not a bank statement, it's not a conversation. It's just... a list. But stop and think about what it actually contains: the articles you looked up at 2am, the videos you saved for "later," the posts about a health scare, a job opening, a relationship. Put enough of those links together and you end up, without meaning to, with a fairly detailed map of someone.

That's why we treat your library the same way we'd treat any sensitive data: with end-to-end encryption. In practice, that means content is encrypted on your device before it ever leaves it. What reaches our servers is ciphertext — not the link itself, not the title, not the thumbnail. We don't hold the key. Only you do.

That changes a few things on the engineering side. Searching inside encrypted data is harder than searching plain text, so we had to figure out how to do that without giving up encryption — and without giving up the instant search that's the whole reason you use Tucky in the first place. We'd rather spend that engineering effort than ask you to blindly trust a privacy policy.

The simple conclusion is this: privacy shouldn't be a premium feature buried in settings. It should be the default architecture. A list of links holds more about you than it looks like — and it deserves the same care as any other piece of your data.`,
      },
      {
        id: "organizar-sem-trabalho",
        date: "Mar 18, 2026",
        title: "Organizing without it becoming a second job: how we designed Tucky's collections",
        excerpt: "Most link managers ask you to become a librarian. Tucky doesn't.",
        body: `We tested several versions of Tucky before landing on the collections system that exists today, and almost all of them failed in the same place: they asked too much of someone who just wanted to save a link quickly. Mandatory tags, folders nested four levels deep, categorizing at the moment of saving. The result is always the same — people stop organizing and the tool turns into a pile.

The decision that changed everything was separating "saving" from "organizing" into two different moments. Saving needs to be instant: you're in the middle of a video, a post, an article, and you don't want to stop and think about taxonomy. That's why a quick save in Tucky asks for nothing — it lands in an inbox and that's it.

Organizing happens later, in batches, once you already have a pile of things to sort — usually a Sunday night or a break at work. That's where multi-select comes in: you mark several links at once and move all of them to the right collection in a single gesture. No opening items one by one, no red tape.

Collections in Tucky also don't force a hierarchy. You can have "Learning & Research" and "Coffee & Chill Spots" side by side, without one needing to be a subfolder of the other. The idea is that the structure reflects how you actually think about the things you save — not how a file system thinks you should.`,
      },
      {
        id: "saindo-do-pocket",
        date: "Apr 2, 2026",
        title: "Leaving Pocket: a quick migration guide",
        excerpt: "Your entire library, without losing a single link — in three steps.",
        body: `If you're reading this, you probably already know Pocket's days are numbered and you're looking for somewhere to take your library. The good news is switching to Tucky takes less than five minutes, and you don't lose anything along the way — not the links, not the organization you already had.

Step one: export your library from Pocket. The tool itself lets you download everything as HTML or CSV from your account settings, usually under the data export section.

Step two: open Tucky, go to Settings → Import, and pick the file you just downloaded. Tucky automatically recognizes HTML, CSV, and JSON formats, so it doesn't matter which option Pocket gave you.

Step three: review. The import recreates your links with their titles, and when available, tags become suggested collections. It's worth a quick pass to confirm everything landed in the right place, but in practice most of the organizing work already comes done.

Once you've migrated, everything lives in your private cloud, encrypted end-to-end — and you can, at any time, export it again as JSON or HTML. Moving here isn't a one-way street: your data stays yours, always.`,
      },
    ],
    pages: {
      sobre: {
        eyebrow: "About Tucky",
        title: "A private home for everything you save.",
        sub: "Tucky was born from a simple annoyance: why does saving something online mean handing that data to someone else to read?",
        founderLine: "By Luiz — better known as Sheylon, maker of Tucky",
        quote: "Hi, I'm Luiz. I built Tucky after losing the same important link one time too many. This is the short version of why it exists and what I believe in.",
        sections: [
          {
            n: "1",
            title: "Why I built Tucky",
            paragraphs: [
              "I'm the kind of person who saves everything: articles, recipes, videos, posts, a job listing, that restaurant someone mentioned in passing. For years I bounced between browser bookmarks, screenshots, and a mental list that never matched reality. The problem was never saving — it was finding it again without it turning into a dead archive nobody ever opens.",
              "The tipping point was realizing I was trusting my whole life — in links — to tools that weren't upfront about what they did with that data. A list of links looks harmless, until you think about how much it reveals about you. So I decided to build the app I actually needed myself: fast to save, easy to organize, and genuinely private.",
            ],
          },
          {
            n: "2",
            title: "What Tucky is",
            paragraphs: [
              "Tucky is your private cloud for links. You save from any app through your phone's share sheet, organize into collections without red tape, and find everything again with instant search — synced between iPhone and Android, encrypted end-to-end.",
              "It's free for everyday use (4 saves a day, forever), with an optional Tucky Pro for people who want unlimited collections and saves. I try to be honest about that: the free tier is genuinely usable every day, and Pro is there for when you outgrow it — not a lock in front of the basics.",
            ],
          },
          {
            n: "3",
            title: "What I believe",
            bullets: [
              { title: "Privacy isn't a premium feature.", text: "Your library is encrypted on your device before it ever leaves it. We don't read it, analyze it, or sell it." },
              { title: "Organizing shouldn't become a second job.", text: "Bulk selection, collections with no forced hierarchy, and a fast interface — the things every other tool made me fight for." },
              { title: "Honest by default.", text: "No fake reviews, no dark patterns, no pretending the free tier does everything. Just a tool I actually use myself." },
            ],
          },
          {
            n: "4",
            title: "Who's behind it",
            paragraphs: [
              "Tucky is built by me, Luiz — also known as Sheylon —, an indie maker running this solo. If you've got feedback, found a rough edge, or want Tucky to handle something specific for you, I read every message at support@tucky.app.",
            ],
          },
        ],
      },
      transparencia: {
        eyebrow: "Transparency",
        title: "How we encrypt your data.",
        sub: "No jargon hidden in fine print — here's exactly how your library stays protected.",
        blocks: [
          { title: "End-to-end encryption", text: "Every link, title, and thumbnail is encrypted on your own device before anything is sent to our servers. What travels and what's stored is always ciphertext." },
          { title: "Zero-knowledge", text: "The key used to encrypt your library is derived from your account and never leaves your control. That means, technically, we have no way to read what you save — even if we wanted to." },
          { title: "Secure sync across devices", text: "When you save something on iPhone and open it on Android, syncing happens over an encrypted channel, and the data is only decrypted locally, on the device with the active session." },
          { title: "Export and deletion anytime", text: "You can export your entire library as JSON or HTML whenever you want, and delete your account — along with all its encrypted data — with a single click." },
        ],
      },
      privacidade: {
        eyebrow: "Privacy Policy",
        title: "Privacy",
        sub: "Last updated: March 2026.",
        blocks: [
          { title: "What data we collect", text: "We only collect what's needed for authentication (email and password) and to sync your encrypted library across your devices. The content of your saved links is encrypted end-to-end and isn't accessible to us." },
          { title: "How we use data", text: "We use account data exclusively to run the service: authenticating your login, syncing your library, and processing subscription payments, when applicable." },
          { title: "Sharing with third parties", text: "We don't sell, rent, or share your data with third parties for advertising purposes. Payment processors receive only what's needed to complete a charge." },
          { title: "Your rights", text: "You can request access, correction, portability, or deletion of your data at any time, directly through the app or via the contact below." },
          { title: "Contact", text: "Privacy questions can be sent to privacy@tucky.app." },
        ],
      },
      termos: {
        eyebrow: "Terms of Use",
        title: "Terms",
        sub: "Last updated: March 2026.",
        blocks: [
          { title: "Acceptance of terms", text: "By creating a Tucky account, you agree to these terms of use and our privacy policy." },
          { title: "Account and responsibilities", text: "You're responsible for keeping your email and password secure. Since your library is encrypted end-to-end, we have no way to recover data for accounts without access to the original account." },
          { title: "Free plan and Tucky Pro", text: "The free plan allows up to 4 saves a day. Tucky Pro removes that limit and unlocks unlimited collections, for $13.99/mo or $154.99/yr, with automatic renewal until canceled." },
          { title: "Cancellation", text: "You can cancel your Pro subscription at any time; access to Pro features continues until the end of the period already paid for." },
          { title: "Limitation of liability", text: "Tucky is provided \"as is.\" We're not responsible for third-party content accessible through the links you save." },
          { title: "Changes to these terms", text: "We may update these terms periodically. Material changes will be communicated inside the app." },
        ],
      },
      suporte: {
        eyebrow: "Support",
        title: "We can help.",
        sub: "A human replies, not a bot — usually within 1 business day.",
        placeholders: { nome: "Your name", email: "Your email", msg: "How can we help?" },
        sendBtn: "Send message",
        sentMsg: "Message sent! We'll reply to your email.",
        emailPrompt: "Prefer email directly? Write to",
        emailAddr: "support@tucky.app",
      },
    },
    footerCopyright: "© 2026 Tucky. All rights reserved.",
  },
};

export const NAV_ORDER = ["inicio", "sobre", "blog", "transparencia", "privacidade", "termos", "suporte"] as const;
export const FOOTER_LINK_IDS = ["sobre", "blog", "termos", "privacidade", "suporte"] as const;

export const PROBLEM_META = [
  { icon: Boxes, color: C.pink },
  { icon: FolderOpen, color: C.blue },
  { icon: Lightbulb, color: C.purple },
];

export const STEPS_META = [
  { n: "01", icon: Share2, color: C.yellow },
  { n: "02", icon: Layers, color: C.pink },
  { n: "03", icon: Search, color: C.blue },
];

export const CONTRAST_COLORS = [C.yellow, C.pink, C.blue, C.purple];

export const PAIN_CHIPS = [
  { Icon: MessageCircle, color: C.pink, top: "6%", left: "8%", rot: -9 },
  { Icon: Globe, color: C.blue, top: "12%", left: "56%", rot: 7 },
  { Icon: Mail, color: C.yellow, top: "58%", left: "10%", rot: 8 },
  { Icon: Smartphone, color: C.purple, top: "56%", left: "58%", rot: -7 },
];

export const PLAYGROUND_COLORS = [C.yellow, C.blue, C.pink, C.purple, C.green];
