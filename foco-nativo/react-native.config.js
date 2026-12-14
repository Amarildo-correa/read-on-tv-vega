module.exports = {
  dependency: {
    platforms: {
      kepler: {
        autolink: {
          FocoNativo: {
            libraryName: 'libFocoNativo.so',
            linkDynamic: true,
            provider: 'application',
            components: [],
            turbomodules: ['FocoNativo'],
          },
        },
      },
    },
  },
};
