module.exports = {
  root: true,
  parserOptions: {
    project: './tsconfig.app.json',
    ecmaVersion: 2022,
    sourceType: 'module'
  },
  extends: [
    'standard-with-typescript',
    'plugin:react/recommended',
    'plugin:react-hooks/recommended'
  ],
  env: {
    browser: true,
    node: true,
    jest: false
  },
  settings: {
    react: {
      version: 'detect'
    }
  },
  rules: {
    '@typescript-eslint/explicit-function-return-type': 'off'
  }
};
