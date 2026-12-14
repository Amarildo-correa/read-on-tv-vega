const React = require('react');
const {View} = require('react-native');

/** O QR vira uma View com o endereço em `value`, para o teste conferir. */
const QRCode = (props) =>
  React.createElement(View, {testID: props.testID, value: props.value});

module.exports = {__esModule: true, default: QRCode};
