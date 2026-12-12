module.exports = {
  AudioManager: {
    areSystemSoundsEnabledAsync: jest.fn(() => Promise.resolve(true)),
    playSystemSoundAsync: jest.fn(() => Promise.resolve(0)),
  },
  AudioSystemSound: {BACK_BUTTON: 1, MENU_BUTTON: 5, ERROR: 15},
};
