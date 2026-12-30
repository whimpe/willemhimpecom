import path from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function newsletterDevApi(): Plugin {
  return {
    name: 'newsletter-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/newsletter', (req, res, next) => {
        if (req.method !== 'POST') {
          next();
          return;
        }

        const chunks: Buffer[] = [];
        req.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
        req.on('end', () => {
          res.setHeader('Content-Type', 'application/json');
          try {
            const payload = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
            const email = typeof payload.email === 'string' ? payload.email.trim() : '';
            const hpConfirm = typeof payload.hp_confirm === 'string' ? payload.hp_confirm.trim() : '';

            if (hpConfirm) {
              res.statusCode = 200;
              res.end(JSON.stringify({ ok: true }));
              return;
            }

            if (!EMAIL_REGEX.test(email) || email.length > 200) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'A valid email is required' }));
              return;
            }

            console.log(JSON.stringify({ type: 'newsletter_signup', email, ts: new Date().toISOString() }));
            res.statusCode = 200;
            res.end(JSON.stringify({ ok: true }));
          } catch {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'Invalid JSON' }));
          }
        });
      });
    },
  };
}

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
        proxy: {
          '/api/board': {
            target: 'http://127.0.0.1:8080',
          },
          '/api/build-agents': {
            target: 'http://127.0.0.1:8080',
          },
          '/api/podcast-feed': {
            target: 'https://anchor.fm',
            changeOrigin: true,
            rewrite: () => '/s/d4838a40/podcast/rss',
          },
        },
      },
      plugins: [react(), newsletterDevApi()],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'import.meta.env.VITE_EMAILJS_SERVICE_ID': JSON.stringify(env.VITE_EMAILJS_SERVICE_ID),
        'import.meta.env.VITE_EMAILJS_TEMPLATE_ID': JSON.stringify(env.VITE_EMAILJS_TEMPLATE_ID),
        'import.meta.env.VITE_EMAILJS_PUBLIC_KEY': JSON.stringify(env.VITE_EMAILJS_PUBLIC_KEY),
        'import.meta.env.VITE_BUILD_ID': JSON.stringify(new Date().toISOString())
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
