// Lokal: npm test · Live: BASE_URL=https://luxfox.net npm test
const live = process.env.BASE_URL;
module.exports = {
  testDir: __dirname,
  workers: 1,
  reporter: 'list',
  use: {
    channel: 'chrome',
    baseURL: live || 'http://localhost:4173',
    viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
    locale: 'de-DE', timezoneId: 'Asia/Bangkok'
  },
  webServer: live ? undefined : { command: 'node server.js', url: 'http://localhost:4173/app-neu/', reuseExistingServer: false }
};
