import { db } from '../db.js';
import crypto from 'crypto';

function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'post-' + Date.now();
}

function sanitizeText(str: string): string {
  if (!str) return '';
  return str
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .trim();
}

export const blogService = {
  async ensureDefaultBlogPosts() {
    try {
      const countRes = await db.query('SELECT COUNT(*)::int AS cnt FROM blog_posts');
      const count = countRes.rows[0]?.cnt || 0;
      if (count === 0) {
        const defaultPosts = [
          {
            id: "criptografia-links",
            title: "Por que criptografia ponta-a-ponta importa até para uma lista de links",
            subtitle: "Parece exagero cifrar uma lista de favoritos — até você pensar no que ela revela sobre você.",
            content: `Uma lista de links parece o tipo de dado mais inofensivo que existe. Não é um extrato bancário, não é uma conversa. É só... uma lista. Mas pare pra pensar no que ela realmente contém: os artigos que você pesquisou às 2h da manhã, os vídeos que guardou pra "ver depois", os posts sobre um problema de saúde, uma vaga de emprego, um relacionamento. Junte o suficiente desses links e você tem, sem querer, um mapa bem detalhado de alguém.\n\nÉ por isso que tratamos sua biblioteca como tratamos qualquer dado sensível: com criptografia ponta-a-ponta. Na prática, isso significa que o conteúdo é cifrado no seu aparelho antes de sair dele. O que chega aos nossos servidores é texto cifrado — não o link em si, não o título, não a miniatura. Nós não temos a chave. Só você tem.\n\nIsso muda algumas coisas na engenharia. Buscar dentro de dados cifrados é mais difícil do que buscar em texto plano, então tivemos que pensar em como fazer isso sem abrir mão da criptografia — e sem abrir mão da busca instantânea que é o motivo de você usar o Tucky. Preferimos gastar esse esforço de engenharia a pedir que você confie cegamente em uma política de privacidade.\n\nA conclusão simples é essa: privacidade não devia ser um recurso premium escondido nas configurações. Devia ser a arquitetura padrão. Uma lista de links guarda mais sobre você do que parece — e por isso ela merece o mesmo cuidado que qualquer outro dado seu.`,
            slug: "criptografia-links",
            status: "PUBLISHED",
            published_at: new Date(Date.now() - 86400000 * 5),
          },
          {
            id: "organizar-sem-trabalho",
            title: "Organizar sem virar um segundo trabalho: como pensamos as coleções do Tucky",
            subtitle: "A maioria dos gerenciadores de links pede que você vire bibliotecário. O Tucky não pede isso.",
            content: `Testamos várias versões do Tucky antes de chegar no sistema de coleções que existe hoje, e quase todas erravam no mesmo lugar: pediam demais de quem só queria salvar um link rápido. Tags obrigatórias, pastas aninhadas em quatro níveis, categorização no momento de salvar. O resultado é sempre o mesmo — as pessoas param de organizar e a ferramenta vira uma pilha.\n\nA decisão que mudou tudo foi separar "salvar" de "organizar" em dois momentos diferentes. Salvar precisa ser instantâneo: você está no meio de um vídeo, de um post, de uma leitura, e não quer parar pra pensar em taxonomia. Por isso o save rápido no Tucky não pede nada — cai numa caixa de entrada e pronto.\n\nOrganizar acontece depois, em lote, quando você já tem uma pilha de coisas pra arrumar — geralmente um domingo à noite ou uma pausa no trabalho. É aí que a seleção múltipla entra: você marca vários links de uma vez e move todos pra coleção certa em um gesto. Sem abrir item por item, sem burocracia.\n\nColeções no Tucky também não têm hierarquia forçada. Você pode ter "Learning & Research" e "Coffee & Chill Spots" lado a lado, sem que um precise ser subpasta do outro. A ideia é que a estrutura reflita como você realmente pensa sobre as coisas que salva — não como um sistema de arquivos acha que você deveria pensar.`,
            slug: "organizar-sem-trabalho",
            status: "PUBLISHED",
            published_at: new Date(Date.now() - 86400000 * 3),
          },
          {
            id: "saindo-do-pocket",
            title: "Saindo do Pocket: um guia rápido de migração",
            subtitle: "Sua biblioteca inteira, sem perder um link — em três passos.",
            content: `Se você está lendo isso, provavelmente já sabe que o Pocket está com os dias contados e está procurando pra onde levar sua biblioteca. A boa notícia é que migrar pro Tucky leva menos de cinco minutos e você não perde nada pelo caminho — nem os links, nem a organização que já tinha.\n\nPrimeiro passo: exporte sua biblioteca do Pocket. A própria ferramenta permite baixar tudo em HTML ou CSV nas configurações de conta — geralmente na seção de exportação de dados.`,
            slug: "saindo-do-pocket",
            status: "PUBLISHED",
            published_at: new Date(Date.now() - 86400000 * 1),
          },
        ];

        for (const p of defaultPosts) {
          await db.query(
            `INSERT INTO blog_posts (id, title, subtitle, content, slug, status, published_at, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
             ON CONFLICT (slug) DO NOTHING`,
            [p.id, p.title, p.subtitle, p.content, p.slug, p.status, p.published_at]
          );
        }
      }
    } catch (e) {
      console.error('Error seeding default blog posts:', e);
    }
  },
  async createPost(
    adminId: string,
    data: {
      title: string;
      subtitle?: string;
      content: string;
      imageUrl?: string | null;
      slug?: string;
      status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
    },
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    if (!data.title || !data.title.trim()) {
      throw new Error('O título do post é obrigatório.');
    }
    if (!data.content || !data.content.trim()) {
      throw new Error('O conteúdo do post é obrigatório.');
    }

    const title = sanitizeText(data.title.trim());
    const subtitle = data.subtitle ? sanitizeText(data.subtitle.trim()) : null;
    const content = sanitizeText(data.content.trim());
    const imageUrl = data.imageUrl ? data.imageUrl.trim() : null;
    const status = (data.status || 'DRAFT').toUpperCase();

    if (!['DRAFT', 'PUBLISHED', 'ARCHIVED'].includes(status)) {
      throw new Error('Status inválido. Use DRAFT, PUBLISHED ou ARCHIVED.');
    }

    let slug = data.slug ? generateSlug(data.slug) : generateSlug(title);
    
    const pool = db.getPool();
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // Ensure slug uniqueness
      let finalSlug = slug;
      let counter = 1;
      while (true) {
        const check = await client.query('SELECT id FROM blog_posts WHERE slug = $1', [finalSlug]);
        if (check.rows.length === 0) break;
        finalSlug = `${slug}-${counter++}`;
      }

      const postId = 'blog_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
      const publishedAt = status === 'PUBLISHED' ? new Date() : null;

      await client.query(
        `INSERT INTO blog_posts (id, title, subtitle, content, image_url, slug, status, created_by, published_at, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())`,
        [postId, title, subtitle, content, imageUrl, finalSlug, status, adminId, publishedAt]
      );

      // Audit log
      const auditId = 'aud_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
      await client.query(
        `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, ip_address, user_agent, created_at)
         VALUES ($1, $2, 'BLOG_POST_CREATED', 'BLOG', $3, $4, $5, $6, NOW())`,
        [auditId, adminId, postId, JSON.stringify({ title: finalSlug, status }), meta?.ipAddress || null, meta?.userAgent || null]
      );

      await client.query('COMMIT');

      return await this.getAdminPostById(postId);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async updatePost(
    adminId: string,
    postId: string,
    data: {
      title?: string;
      subtitle?: string;
      content?: string;
      imageUrl?: string | null;
      slug?: string;
      status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
    },
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    const pool = db.getPool();
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const existingRes = await client.query('SELECT * FROM blog_posts WHERE id = $1', [postId]);
      if (existingRes.rows.length === 0) {
        throw new Error('Publicação não encontrada.');
      }
      const current = existingRes.rows[0];

      const title = data.title !== undefined ? sanitizeText(data.title.trim()) : current.title;
      const subtitle = data.subtitle !== undefined ? (data.subtitle ? sanitizeText(data.subtitle.trim()) : null) : current.subtitle;
      const content = data.content !== undefined ? sanitizeText(data.content.trim()) : current.content;
      const imageUrl = data.imageUrl !== undefined ? (data.imageUrl ? data.imageUrl.trim() : null) : current.image_url;
      const status = data.status !== undefined ? data.status.toUpperCase() : current.status;

      if (!['DRAFT', 'PUBLISHED', 'ARCHIVED'].includes(status)) {
        throw new Error('Status inválido.');
      }

      let slug = current.slug;
      if (data.slug && data.slug.trim() !== current.slug) {
        const candidate = generateSlug(data.slug);
        let finalSlug = candidate;
        let counter = 1;
        while (true) {
          const check = await client.query('SELECT id FROM blog_posts WHERE slug = $1 AND id != $2', [finalSlug, postId]);
          if (check.rows.length === 0) break;
          finalSlug = `${candidate}-${counter++}`;
        }
        slug = finalSlug;
      }

      let publishedAt = current.published_at;
      if (status === 'PUBLISHED' && !current.published_at) {
        publishedAt = new Date();
      } else if (status === 'DRAFT' || status === 'ARCHIVED') {
        // keep or reset? Rule: published_at set when published
      }

      await client.query(
        `UPDATE blog_posts 
         SET title = $1, subtitle = $2, content = $3, image_url = $4, slug = $5, status = $6, published_at = $7, updated_at = NOW()
         WHERE id = $8`,
        [title, subtitle, content, imageUrl, slug, status, publishedAt, postId]
      );

      const auditId = 'aud_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
      await client.query(
        `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, ip_address, user_agent, created_at)
         VALUES ($1, $2, 'BLOG_POST_UPDATED', 'BLOG', $3, $4, $5, $6, NOW())`,
        [auditId, adminId, postId, JSON.stringify({ title, status }), meta?.ipAddress || null, meta?.userAgent || null]
      );

      await client.query('COMMIT');
      return await this.getAdminPostById(postId);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async publishPost(adminId: string, postId: string, meta?: { ipAddress?: string; userAgent?: string }) {
    return this.updatePost(adminId, postId, { status: 'PUBLISHED' }, meta);
  },

  async archivePost(adminId: string, postId: string, meta?: { ipAddress?: string; userAgent?: string }) {
    return this.updatePost(adminId, postId, { status: 'ARCHIVED' }, meta);
  },

  async getAdminPosts(options?: { status?: string; q?: string; limit?: number; offset?: number }) {
    await this.ensureDefaultBlogPosts();
    const limit = options?.limit ? Math.min(Math.max(options.limit, 1), 100) : 25;
    const offset = options?.offset ? Math.max(options.offset, 0) : 0;

    let whereClauses: string[] = [];
    let params: any[] = [];
    let paramIdx = 1;

    if (options?.status) {
      whereClauses.push(`p.status = $${paramIdx++}`);
      params.push(options.status.toUpperCase());
    }

    if (options?.q) {
      whereClauses.push(`(p.title ILIKE $${paramIdx} OR p.subtitle ILIKE $${paramIdx} OR p.content ILIKE $${paramIdx})`);
      params.push(`%${options.q}%`);
      paramIdx++;
    }

    const whereStr = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countRes = await db.query(
      `SELECT COUNT(*)::int AS total FROM blog_posts p ${whereStr}`,
      params
    );
    const total = countRes.rows[0]?.total || 0;

    params.push(limit);
    params.push(offset);

    const listRes = await db.query(
      `SELECT p.*, u.name as author_name
       FROM blog_posts p 
       LEFT JOIN users u ON p.created_by = u.id 
       ${whereStr} 
       ORDER BY p.created_at DESC 
       LIMIT $${paramIdx++} OFFSET $${paramIdx++}`,
      params
    );

    return {
      posts: listRes.rows.map(r => ({
        id: r.id,
        title: r.title,
        subtitle: r.subtitle,
        content: r.content,
        imageUrl: r.image_url,
        slug: r.slug,
        status: r.status,
        createdBy: r.created_by,
        authorName: r.author_name,
        publishedAt: r.published_at,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      })),
      total,
      limit,
      offset,
    };
  },

  async getAdminPostById(id: string) {
    const res = await db.query(
      `SELECT p.*, u.name as author_name
       FROM blog_posts p 
       LEFT JOIN users u ON p.created_by = u.id 
       WHERE p.id = $1`,
      [id]
    );
    if (res.rows.length === 0) return null;
    const r = res.rows[0];
    return {
      id: r.id,
      title: r.title,
      subtitle: r.subtitle,
      content: r.content,
      imageUrl: r.image_url,
      slug: r.slug,
      status: r.status,
      createdBy: r.created_by,
      authorName: r.author_name,
      publishedAt: r.published_at,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  },

  async getPublicPosts(options?: { limit?: number; offset?: number }) {
    await this.ensureDefaultBlogPosts();
    const limit = options?.limit ? Math.min(Math.max(options.limit, 1), 50) : 20;
    const offset = options?.offset ? Math.max(options.offset, 0) : 0;

    const res = await db.query(
      `SELECT id, title, subtitle, content, image_url, slug, published_at, created_at
       FROM blog_posts 
       WHERE status = 'PUBLISHED' 
       ORDER BY published_at DESC, created_at DESC 
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    return res.rows.map(r => ({
      id: r.id,
      title: r.title,
      subtitle: r.subtitle,
      content: r.content,
      imageUrl: r.image_url,
      slug: r.slug,
      publishedAt: r.published_at || r.created_at,
    }));
  },

  async getPublicPostBySlug(slug: string) {
    const res = await db.query(
      `SELECT id, title, subtitle, content, image_url, slug, published_at, created_at
       FROM blog_posts 
       WHERE slug = $1 AND status = 'PUBLISHED'`,
      [slug]
    );

    if (res.rows.length === 0) return null;
    const r = res.rows[0];
    return {
      id: r.id,
      title: r.title,
      subtitle: r.subtitle,
      content: r.content,
      imageUrl: r.image_url,
      slug: r.slug,
      publishedAt: r.published_at || r.created_at,
    };
  }
};
