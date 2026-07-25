import {defineConfigWithVueTs, vueTsConfigs} from "@vue/eslint-config-typescript";
import pluginVue from "eslint-plugin-vue";
import pluginVitest from "@vitest/eslint-plugin";
import pluginOxlint from "eslint-plugin-oxlint";
import oxlint from "eslint-plugin-oxlint";
import {globalIgnores} from "eslint/config";


export function createVueConfig(projectDir) {
    return defineConfigWithVueTs(
        { files: ["**/*.{ts,mts,tsx,vue}"] },
        globalIgnores(["**/dist/**", "**/dist-ssr/**", "**/coverage/**"]),
        {
            files: ["**/*.vue"],
            languageOptions: {
                parserOptions: { tsconfigRootDir: projectDir },
            },
        },
        pluginVue.configs["flat/essential"],
        vueTsConfigs.recommended,
        {
            ...pluginVitest.configs.recommended,
            files: ["src/**/__tests__/*"],
        },
        ...pluginOxlint.configs["flat/recommended"],
        {
            rules: {
                "vue/multi-word-component-names": "off",
            },
        },
        {
            files: ["**/*.{ts,mts,tsx}"],
            languageOptions: {
                parserOptions: {
                    tsconfigRootDir: projectDir,
                    project: ["./tsconfig.app.json", "./tsconfig.node.json", "./tsconfig.vitest.json"],
                },
            },
        },
    oxlint.configs['flat/recommended']

    );
}