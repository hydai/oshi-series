import { createApp } from "vue";
import { createWebHistory } from "vue-router";
import App from "./App.vue";
import { createAppRouter } from "./router";
import "@fontsource/doto/900.css";
import "@fontsource-variable/jetbrains-mono";
import "./style.css";
import "./classic.css";

createApp(App).use(createAppRouter(createWebHistory())).mount("#app");
