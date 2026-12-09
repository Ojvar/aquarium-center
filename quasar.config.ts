// Configuration for your app
// https://v2.quasar.dev/quasar-cli-vite/quasar-config-file
import { defineConfig } from '#q-app';

export default defineConfig(() => {
  return {
    boot: [],
    css: ['app.css'],
    extras: ['roboto-font', 'material-icons'],

    build: {
      target: {},
      typescript: {
        strict: true,
        vueShim: true,
      },
      vueRouterMode: 'hash',
      extendViteConf(viteConf) {
        viteConf.build = {
          ...viteConf.build,
          // three.js is intentionally shipped as its own chunk
          chunkSizeWarningLimit: 900,
        };
      },
    },

    devServer: {
      open: false,
    },

    framework: {
      config: {
        dark: true,
        brand: {
          primary: '#22b8cf',
          secondary: '#1971c2',
          accent: '#63e6be',
          dark: '#0d1b2a',
          'dark-page': '#07111c',
          positive: '#40c057',
          negative: '#fa5252',
          info: '#4dabf7',
          warning: '#fab005',
        },
        notify: { position: 'top', timeout: 2200 },
      },
      plugins: ['Dialog', 'Notify'],
    },

    animations: [],
  };
});
