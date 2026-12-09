// https://github.com/michael-ciniawsky/postcss-load-config

import autoprefixer from 'autoprefixer';
import rtlcss from 'postcss-rtlcss';

export default {
  plugins: [
    autoprefixer({
      overrideBrowserslist: ['baseline widely available'],
    }),
    // RTL (fa/ar): generates [dir="rtl"] variants of direction-sensitive rules.
    rtlcss(),
  ],
};
