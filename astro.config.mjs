import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { remarkMdLinks } from './plugins/remark-md-links.mjs';

export default defineConfig({
  site: 'https://shenshuai89.github.io',
  base: '/',
  integrations: [sitemap()],
  markdown: {
    shikiConfig: {
      theme: 'one-dark-pro',
      wrap: false,
    },
    remarkPlugins: [remarkMdLinks],
  },
});
