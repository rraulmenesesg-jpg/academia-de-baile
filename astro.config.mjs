import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import preact from '@astrojs/preact';

export default defineConfig({
  output: 'static',
  adapter: cloudflare({
    imageService: 'passthrough'
  }),
  integrations: [preact()],
  redirects: {
    '/index.html': '/',
    '/clases.html': '/clases',
    '/Nuestro_Trabajo.html': '/nuestro-trabajo',
    '/Servicios_danza.html': '/servicios',
    '/socios/pages/login.html': '/socios/login',
    '/socios/pages/register.html': '/socios/register',
    '/socios/pages/mi-horario.html': '/socios/mi-horario',
    '/socios/pages/admin-horarios.html': '/socios/admin-horarios'
  }
});
