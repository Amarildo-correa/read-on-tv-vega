const React = require('react');
const {View} = require('react-native');

const Peca = ({children}) => React.createElement(View, null, children);

module.exports = {
  __esModule: true,
  default: Peca,
  Circle: Peca,
  G: Peca,
  Path: Peca,
};
