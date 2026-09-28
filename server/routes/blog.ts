import { Router, Request, Response } from 'express';
import { requireAdmin } from '../middleware/auth.js';
import { blogService } from '../services/blogService.js';

export const blogRouter = Router();
export const adminBlogRouter = Router();

// ==================== PUBLIC BLOG ROUTES (/api/blog) ====================

blogRouter.get('/', async (req: Request, res: Response) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
    const offset = req.query.offset ? parseInt(req.query.offset as string, 10) : 0;
    const posts = await blogService.getPublicPosts({ limit, offset });
    res.json({ posts });
  } catch (err: any) {
    console.error('[Public Blog List Error]:', err);
    res.status(500).json({ error: 'Erro ao listar posts do blog', details: err.message });
  }
});

blogRouter.get('/:slug', async (req: Request, res: Response) => {
  const slug = req.params.slug;
  try {
    const post = await blogService.getPublicPostBySlug(slug);
    if (!post) {
      return res.status(404).json({ error: 'Artigo não encontrado.' });
    }
    res.json(post);
  } catch (err: any) {
    console.error('[Public Blog Detail Error]:', err);
    res.status(500).json({ error: 'Erro ao carregar artigo', details: err.message });
  }
});

// ==================== ADMIN BLOG ROUTES (/api/admin/blog) ====================

adminBlogRouter.get('/', requireAdmin, async (req: Request, res: Response) => {
  const status = req.query.status as string | undefined;
  const q = req.query.q as string | undefined;
  const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 25;
  const offset = req.query.offset ? parseInt(req.query.offset as string, 10) : 0;

  try {
    const result = await blogService.getAdminPosts({ status, q, limit, offset });
    res.json(result);
  } catch (err: any) {
    console.error('[Admin Blog List Error]:', err);
    res.status(500).json({ error: 'Erro ao listar posts no admin', details: err.message });
  }
});

adminBlogRouter.get('/:id', requireAdmin, async (req: Request, res: Response) => {
  const postId = req.params.id;
  try {
    const post = await blogService.getAdminPostById(postId);
    if (!post) {
      return res.status(404).json({ error: 'Publicação não encontrada.' });
    }
    res.json({ post });
  } catch (err: any) {
    console.error('[Admin Blog Detail Error]:', err);
    res.status(500).json({ error: 'Erro ao detalhar publicação', details: err.message });
  }
});

adminBlogRouter.post('/', requireAdmin, async (req: Request, res: Response) => {
  const adminId = req.userId!;
  const ipAddress = req.ip || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  try {
    const { title, subtitle, content, imageUrl, slug, status } = req.body;
    const post = await blogService.createPost(adminId, { title, subtitle, content, imageUrl, slug, status }, { ipAddress, userAgent });
    res.status(201).json({ success: true, post });
  } catch (err: any) {
    console.error('[Admin Blog Create Error]:', err);
    res.status(400).json({ error: err.message });
  }
});

adminBlogRouter.patch('/:id', requireAdmin, async (req: Request, res: Response) => {
  const adminId = req.userId!;
  const postId = req.params.id;
  const ipAddress = req.ip || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  try {
    const { title, subtitle, content, imageUrl, slug, status } = req.body;
    const post = await blogService.updatePost(adminId, postId, { title, subtitle, content, imageUrl, slug, status }, { ipAddress, userAgent });
    res.json({ success: true, post });
  } catch (err: any) {
    console.error('[Admin Blog Update Error]:', err);
    res.status(400).json({ error: err.message });
  }
});

adminBlogRouter.post('/:id/publish', requireAdmin, async (req: Request, res: Response) => {
  const adminId = req.userId!;
  const postId = req.params.id;
  const ipAddress = req.ip || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  try {
    const post = await blogService.publishPost(adminId, postId, { ipAddress, userAgent });
    res.json({ success: true, post });
  } catch (err: any) {
    console.error('[Admin Blog Publish Error]:', err);
    res.status(400).json({ error: err.message });
  }
});

adminBlogRouter.post('/:id/archive', requireAdmin, async (req: Request, res: Response) => {
  const adminId = req.userId!;
  const postId = req.params.id;
  const ipAddress = req.ip || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  try {
    const post = await blogService.archivePost(adminId, postId, { ipAddress, userAgent });
    res.json({ success: true, post });
  } catch (err: any) {
    console.error('[Admin Blog Archive Error]:', err);
    res.status(400).json({ error: err.message });
  }
});
