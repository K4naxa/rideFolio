import { createVueConfig } from "@repo/eslint-config/vue";
import { fileURLToPath } from "node:url";

const __dirname = fileURLToPath(new URL(".", import.meta.url));

export default createVueConfig(__dirname);
