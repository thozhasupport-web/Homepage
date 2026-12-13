import { defineConfig } from 'astro/config';

// New GitHub Pages project site: https://thozhasupport-web.github.io/Homepage/
export default defineConfig({
  site: 'https://thozhasupport-web.github.io',
  base: '/Homepage',
  trailingSlash: 'ignore',
  output: 'static',
  build: { assets: '_assets', inlineStylesheets: 'always' },
});
