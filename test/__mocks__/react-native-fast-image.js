// O módulo nativo não existe no Jest: a foto vira o Image do React Native.
const React = require('react');
const {Image} = require('react-native');

const FastImage = (props) => React.createElement(Image, props);
FastImage.resizeMode = {
  contain: 'contain',
  cover: 'cover',
  stretch: 'stretch',
  center: 'center',
};
FastImage.priority = {low: 'low', normal: 'normal', high: 'high'};
FastImage.preload = jest.fn();

module.exports = {__esModule: true, default: FastImage};
