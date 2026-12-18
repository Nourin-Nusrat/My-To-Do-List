const globals = require("globals");

module.exports = [
  {
    files: ["js/**/*.js", "sw.js"],
    languageOptions: { sourceType: "script", globals: { ...globals.browser, ...globals.serviceworker, module: "readonly" } },
    rules: { "no-undef": "off", "no-unused-vars": "off" }, // scripts share globals via <script> tags
  },
  {
    files: ["tests/**/*.js", "eslint.config.js"],
    languageOptions: { sourceType: "commonjs", globals: { ...globals.node, ...globals.jest } },
  },
];
