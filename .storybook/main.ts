import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  "stories": [
    "../src/**/*.mdx",
    "../src/**/*.stories.@(js|jsx|mjs|ts|tsx)"
  ],
  "addons": [
    "@chromatic-com/storybook",
    "@storybook/addon-a11y",
    "@storybook/addon-docs",
    "@storybook/addon-mcp"
  ],
  "framework": "@storybook/react-vite",
  // The app's vite.config.ts registers vite-plugin-pwa, which Storybook inherits
  // by default. It tries to precache Storybook's own manager bundle (a multi-MB
  // static app, not the PWA) and fails the build on the workbox size limit.
  // Storybook isn't a PWA, so drop those plugins here rather than touching the
  // app's production PWA config.
  async viteFinal(viteConfig) {
    // Plugin arrays can nest (VitePWA() returns an array of plugins), so flatten
    // before filtering by name.
    viteConfig.plugins = (viteConfig.plugins ?? [])
      .flat(Infinity)
      .filter((plugin) => {
        const name = plugin && typeof plugin === 'object' && 'name' in plugin ? plugin.name : undefined;
        return typeof name !== 'string' || !name.startsWith('vite-plugin-pwa');
      });
    return viteConfig;
  },
};
export default config;