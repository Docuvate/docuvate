const RAW_LENGTH = /(?<![\w.-])-?(?!1px|0\.5px)[\d.]+(px|rem)\b/;

/** @type {import('stylelint').Config} */
export default {
  extends: ['stylelint-config-standard'],
  rules: {
    'color-no-hex': true,
    // Type, spacing, radii and layers come from @docuvate/tokens (docs/design-system.md). 1px is a hairline.
    'declaration-property-value-disallowed-list': {
      '/^(font-size|(row-|column-)?gap|(margin|padding)(-.*)?)$/': [RAW_LENGTH],
      '/^border(-.*)?-radius$/': [RAW_LENGTH, /50%/, /100%/],
      'font-weight': [/\d/],
      'z-index': [/^([3-9]|\d{2,})/],
    },
    'import-notation': null,
    'selector-class-pattern': null,
    'color-function-notation': null,
    'alpha-value-notation': null,
    'media-feature-range-notation': null,
    'no-descending-specificity': null,
    'custom-property-empty-line-before': null,
    'rule-empty-line-before': null,
    'comment-empty-line-before': null,
    'declaration-block-single-line-max-declarations': null,
    'length-zero-no-unit': null,
    'shorthand-property-no-redundant-values': null,
    'value-no-vendor-prefix': null,
    'property-no-vendor-prefix': null,
    'declaration-property-value-keyword-no-deprecated': null,
    'keyframes-name-pattern': null,
    'font-family-name-quotes': null,
    'declaration-block-no-redundant-longhand-properties': null,
    'number-max-precision': null,
    'no-duplicate-selectors': null,
    'declaration-empty-line-before': null,
  },
  ignoreFiles: ['**/node_modules/**', 'src/generated/**'],
};
