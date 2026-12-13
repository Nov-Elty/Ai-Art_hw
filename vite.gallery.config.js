import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [{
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
      output: {
        manualChunks(id) {
          if (id.endsWith('/three.core.js')) return 'three-core';
          if (id.includes('/node_modules/three/')) return 'three-renderer';
        }
      }
    }
  }
});
