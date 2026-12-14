const baseConfig = require('../../eslint.config.cjs');

module.exports = [
  ...baseConfig,
  {
    ignores: ['rust/**/target/**', 'rust/**/.rust-anything/**', 'rust/**/index.cjs'],
  },
];
