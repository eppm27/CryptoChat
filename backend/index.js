const app = require("./app");
const { refreshNews } = require("./services/newsService");
const {
  REFRESH_INTERVAL,
  initializeCryptoService,
  updateCryptoInfoMongo,
} = require("./services/frontendCryptoService");

const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});

// Background refreshes run here, once, and only when the server starts (not when a module is
// imported, e.g. by tests). News and the crypto list update now, then hourly.
refreshNews();
setInterval(refreshNews, 60 * 60 * 1000);

initializeCryptoService().catch((error) => {
  console.error("Error during crypto service initialization:", error);
});
setInterval(updateCryptoInfoMongo, REFRESH_INTERVAL);
