import { createRequire } from "node:module";

/* The plugin is resolved from this package, not by name: Prettier resolves bare plugin
   names from the formatting cwd, and pnpm doesn't expose this package's dependencies
   to the apps that use the config. */
const require = createRequire(import.meta.url);

export default {
  plugins: [require.resolve("prettier-plugin-tailwindcss")],
  trailingComma: "all",
  endOfLine: "auto",
  printWidth: 120,
};
