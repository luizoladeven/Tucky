// @ts-ignore
import serverModule from '../dist/server.cjs';

function resolveApp(mod: any) {
  if (typeof mod === 'function') return mod;
  if (mod && typeof mod.default === 'function') return mod.default;
  if (mod && typeof mod.app === 'function') return mod.app;
  if (mod && mod.default && typeof mod.default.default === 'function') return mod.default.default;
  if (mod && mod.default && typeof mod.default.app === 'function') return mod.default.app;
  return null;
}

const app = resolveApp(serverModule);

export default function handler(req: any, res: any) {
  if (!app || typeof app !== 'function') {
    console.error(
      '[Vercel Serverless Error] Compiled Express application is not callable. Received exports shape:',
      Object.keys(serverModule || {})
    );
    return res.status(500).json({
      error: 'Serverless application entrypoint failed to initialize Express application.',
      code: 'SERVERLESS_HANDLER_INIT_FAILED'
    });
  }

  // Na Vercel Serverless Function, se a rota reescrita vier sem /api (ex: /auth/login),
  // garantimos o prefixo /api para casar perfeitamente com os endpoints do Express.
  if (req.url && !req.url.startsWith('/api')) {
    req.url = `/api${req.url.startsWith('/') ? '' : '/'}${req.url}`;
  }
  return app(req, res);
}


