const React = require('react');
const {View} = require('react-native');

module.exports = {
  TVFocusGuideView: React.forwardRef((props, ref) =>
    React.createElement(View, {...props, ref}),
  ),
  FocusManager: {focus: jest.fn()},
  useTVEventHandler: jest.fn(),
  useKeplerAppStateManager: jest.fn(),
};
