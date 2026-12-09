/* One config for the whole monorepo: Prettier looks up the nearest config from each
   file, so every package resolves to this one. Prettier and its plugin are installed
   only here. `tailwindStylesheet` points the class sorter at the theme, so custom
   utilities (surface-N, mono-label, …) sort as known classes. */
export default {
  plugins: ["prettier-plugin-tailwindcss"],
  tailwindStylesheet: "./apps/web/src/assets/main.css",
  trailingComma: "all",
  endOfLine: "auto",
  printWidth: 120,
};
