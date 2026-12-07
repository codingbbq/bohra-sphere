const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');
const path = require('path');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

function escapePathForRegex(targetPath) {
  return targetPath.replace(/[|\\{}()[\]^$+*?.]/g, '\\$&');
}

const existingBlockList = config.resolver.blockList
  ? Array.isArray(config.resolver.blockList)
    ? config.resolver.blockList
    : [config.resolver.blockList]
  : [];

config.watchFolders = [monorepoRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules', '.pnpm', 'node_modules'),
];
config.resolver.unstable_enableSymlinks = true;
config.resolver.blockList = [
  ...existingBlockList,
  new RegExp(`^${escapePathForRegex(path.resolve(projectRoot, 'android'))}[\\\\/](build|app[\\\\/]build|\\.gradle|\\.cxx)[\\\\/].*`),
  new RegExp(`^${escapePathForRegex(path.resolve(projectRoot, 'ios'))}[\\\\/](build|Pods)[\\\\/].*`),
  new RegExp(`^${escapePathForRegex(path.resolve(monorepoRoot, 'apps', 'web'))}[\\\\/].*`),
  new RegExp(`^${escapePathForRegex(path.resolve(monorepoRoot, 'apps', 'api'))}[\\\\/].*`),
  new RegExp(`^${escapePathForRegex(path.resolve(monorepoRoot, 'packages', 'database'))}[\\\\/].*`),
  new RegExp(`^${escapePathForRegex(path.resolve(monorepoRoot, '.turbo'))}[\\\\/].*`),
];

// NativeWind v4: compile global.css (Tailwind v3) and use a 16px rem on native so
// spacing utilities (p-4 = 16px, px-5 = 20px) match the web scale.
module.exports = withNativeWind(config, { input: './global.css', inlineRem: 16 });
