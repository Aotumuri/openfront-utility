// Responsibility: application entry point — creates the Vue app with i18n and global styles.
import { createApp } from "vue";
import { createI18n } from "vue-i18n";
import App from "./App.vue";
import En from "./Locales/En.json";
import Ja from "./Locales/Ja.json";
import "./Styles/Base.css";
import { initPwa } from "./Composables/UsePwaUpdate";

const i18n = createI18n({ legacy: false, locale: "en", fallbackLocale: "en", messages: { en: En, ja: Ja } });
createApp(App).use(i18n).mount("#app");
initPwa();
