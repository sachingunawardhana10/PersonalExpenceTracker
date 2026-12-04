const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Enable WebAssembly files for Expo SQLite
config.resolver.assetExts.push("wasm");

// Required headers for SQLite web support
config.server.enhanceMiddleware = (middleware) => {
  return (req, res, next) => {
    res.setHeader("Cross-Origin-Embedder-Policy", "credentialless");

    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");

    middleware(req, res, next);
  };
};

module.exports = config;
