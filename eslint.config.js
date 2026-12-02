import js from "@eslint/js";
import tseslint from "typescript-eslint";
import vue from "eslint-plugin-vue";
import globals from "globals";

export default [{ ignores: ["dist", "node_modules"] }, js.configs.recommended, ...tseslint.configs.recommended, ...vue.configs["flat/essential"], { files: ["**/*.vue"], languageOptions: { parserOptions: { parser: tseslint.parser } } }, { languageOptions: { globals: { ...globals.browser, ...globals.node, __BUILD_COMMIT__: "readonly", __BUILD_TIME__: "readonly" } } }, { rules: { "vue/multi-word-component-names": "off", "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }] } }];
