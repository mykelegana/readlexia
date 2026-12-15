const path = require('path');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

const repoRoot = path.resolve(__dirname, '..');
const engineSource = path.join(repoRoot, 'packages', 'engine', 'src', 'index.ts');

/**
 * Metro configuration for the npm-workspaces monorepo.
 * The app reads the engine's TypeScript source directly, so it needs no separate build step.
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  watchFolders: [path.join(repoRoot, 'packages', 'engine'), path.join(repoRoot, 'node_modules')],
  resolver: {
    nodeModulesPaths: [path.join(__dirname, 'node_modules'), path.join(repoRoot, 'node_modules')],
    resolveRequest: (context, moduleName, platform) => {
      if (moduleName === '@readlexia/engine') {
        return { type: 'sourceFile', filePath: engineSource };
      }
      return context.resolveRequest(context, moduleName, platform);
    },
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
