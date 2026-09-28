// @ts-ignore
import serverModule from '../dist/server.cjs';

const app = serverModule.default || serverModule.app || serverModule;

export default function handler(req: any, res: any) {
  // Na Vercel Serverless Function, se a rota reescrita vier sem /api (ex: /auth/login),
  // garantimos o prefixo /api para casar perfeitamente com os endpoints do Express.
  if (req.url && !req.url.startsWith('/api')) {
    req.url = `/api${req.url.startsWith('/') ? '' : '/'}${req.url}`;
  }
  return app(req, res);
}


