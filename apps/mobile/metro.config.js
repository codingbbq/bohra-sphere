const { getDefaultConfig } = require('expo/metro-config');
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

module.exports = config;
