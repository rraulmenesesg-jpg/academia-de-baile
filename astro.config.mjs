import { defineConfig, passthroughImageService } from 'astro/config';
import preact from '@astrojs/preact';

export default defineConfig({
  output: 'static',
  image: {
    service: passthroughImageService()
  },
  integrations: [preact()]
});
