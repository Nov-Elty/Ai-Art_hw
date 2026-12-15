import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [{
    name: 'gallery-dev-img-proxy',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/img-proxy', async (req, res) => {
        try {
          const target = new URL(req.url, 'http://localhost').searchParams.get('url');
          if (!target || !/^https?:/i.test(target)) { res.statusCode = 400; res.end('Bad URL'); return; }
          const upstream = await fetch(target);
          res.setHeader('Content-Type', upstream.headers.get('content-type') || 'image/png');
          res.setHeader('Access-Control-Allow-Origin', '*');
          const buf = Buffer.from(await upstream.arrayBuffer());
          res.end(buf);
        } catch (err) {
          res.statusCode = 502;
          res.end(String(err));
        }
      });
    }
  }, {
    name: 'gallery-production-collection',
    apply: 'build',
    enforce: 'pre',
    transform(code,id) {
      if(!id.replaceAll('\\','/').endsWith('/src/frontend/data/collection.json'))return;
      return JSON.stringify(JSON.parse(code).map(({reviewMedia,...record})=>record));
    }
  }],
  build: {
    rolldownOptions: {
      input:['index.html','entrance-editor.html'],
      output: {
        manualChunks(id) {
          if (id.endsWith('/three.core.js')) return 'three-core';
          if (id.includes('/node_modules/three/')) return 'three-renderer';
        }
      }
    }
  }
});
