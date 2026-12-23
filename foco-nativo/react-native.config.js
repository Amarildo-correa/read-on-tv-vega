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
          // Toast do Fire TV (src/services/toastSistema.ts): a biblioteca vem no Vega OS, mas
          // nenhum pacote da Amazon a liga ao app.
          NotificationManagerLib: {
            libraryName: 'libkeplerscript-notification-manager-lib-1.so',
            linkDynamic: true,
            components: [],
            turbomodules: ['NotificationManager'],
          },
        },
      },
    },
  },
};
