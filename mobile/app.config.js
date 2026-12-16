/** app.json holds the settings. This adds Google's file for push notifications once it is here, so the app also builds without it. */
const { existsSync } = require("node:fs"), { join } = require("node:path");
module.exports = ({ config }) => (existsSync(join(__dirname, "google-services.json")) ? { ...config, android: { ...config.android, googleServicesFile: "./google-services.json" } } : config);
