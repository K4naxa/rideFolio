import eslint from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import oxlint from 'eslint-plugin-oxlint';

export function createNestConfig(projectDir) {
    return tseslint.config(
        { ignores: ['eslint.config.mjs', 'eslint.config.js', '**/*.spec.ts', 'dist/**'] },
        eslint.configs.recommended,
        ...tseslint.configs.recommendedTypeChecked,
        eslintPluginPrettierRecommended,
        {
            languageOptions: {
                globals: { ...globals.node, ...globals.jest },
                sourceType: 'commonjs',
                parserOptions: {
                    projectService: true,
                    tsconfigRootDir: projectDir,
                },
            },
        },
        {
            rules: {
                '@typescript-eslint/no-explicit-any': 'off',
                '@typescript-eslint/no-floating-promises': 'warn',
                '@typescript-eslint/no-unsafe-argument': 'warn',
            },
        },
        oxlint.configs['flat/recommended']
    );
}