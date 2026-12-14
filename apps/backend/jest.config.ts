export default {
  displayName: 'backend',
  preset: '../../jest.preset.js',
  testEnvironment: 'node',
  transform: {
    '^.+\\.[tj]s$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.spec.json' }],
  },
  // wasm-bindgen's generated CommonJS; ts-jest warns on every .js it is handed without allowJs.
  transformIgnorePatterns: ['/node_modules/', '/experiments/rust-deduction/pkg/'],
  moduleFileExtensions: ['ts', 'js', 'html'],
  coverageDirectory: '../../coverage/apps/backend',
};
