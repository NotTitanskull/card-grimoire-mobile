/**
 * @file ESLint configuration based on Expo rules. Checks source-code and React Hook usage while
 * ignoring generated dist output.
 */

const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
module.exports = defineConfig([expoConfig, { ignores: ['dist/**'] }]);
