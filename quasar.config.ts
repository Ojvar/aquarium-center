// Configuration for your app
// https://v2.quasar.dev/quasar-cli-vite/quasar-config-file
import { defineConfig } from '#q-app';

export default defineConfig(() => {
  return {
    boot: ['i18n', 'app'],
    css: ['app.css'],
    extras: ['material-icons'],

    build: {
      target: {},
      typescript: {
        strict: true,
        vueShim: true,
      },
      vueRouterMode: 'hash',
      extendViteConf(viteConf) {
        viteConf.define = {
          ...viteConf.define,
          // vue-i18n feature flags (composition API only, JIT message compiler)
          __VUE_I18N_FULL_INSTALL__: true,
          __VUE_I18N_LEGACY_API__: false,
          __INTLIFY_PROD_DEVTOOLS__: false,
          __INTLIFY_JIT_COMPILATION__: true,
          __INTLIFY_DROP_MESSAGE_COMPILER__: false,
        };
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
      lang: 'en-US',
      config: {
        dark: false,
        brand: {
          primary: '#0f9fb0',
          secondary: '#0b2545',
          accent: '#3ddbd9',
          dark: '#0d1b2a',
          'dark-page': '#07111c',
          positive: '#1f9d55',
          negative: '#e03131',
          info: '#1c7ed6',
          warning: '#f59f00',
        },
        notify: { position: 'top', timeout: 2400 },
        loadingBar: { color: 'accent', size: '3px' },
      },
      plugins: ['Dialog', 'Notify', 'LoadingBar', 'Meta'],
    },

    animations: [],
  };
});
