const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://facebook.github.io/metro/docs/configuration
 *
 * `base/` é o app Lightning/Blits de referência (somente leitura): fora do bundle.
 *
 * @type {import('metro-config').MetroConfig}
 */
const config = {
  resolver: {
    blockList: [/\/base\/.*/],
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
