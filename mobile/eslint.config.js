const { defineConfig } = require("eslint/config");
const expo = require("eslint-config-expo/flat");
module.exports = defineConfig([expo,
  // TypeScript already checks these names, and this rule can't read the way expo-notifications exports its enums.
  { rules: { "import/namespace": "off" } },
  { ignores: ["dist/*", ".expo/*"] }]);
