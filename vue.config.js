const path = require("path");

// RNNoise (voice chat noise suppression): its audio worklet and WebAssembly
// files are served next to our voice gate (public/voice/voiceGate.js)
const noiseSuppressor = path.dirname(
  require.resolve("@sapphi-red/web-noise-suppressor"),
);

module.exports = {
  // the Cloudflare Worker in voice-server/ serves the app from its root
  publicPath: "/",
  // `npm run serve`: the live session, voice and text chat go to the Worker
  // running locally (`npm run dev` in voice-server/), as on the published
  // site, where the Worker serves both (VUE_APP_VOICE_URL=/ in .env)
  devServer: {
    proxy: Object.fromEntries(
      ["/live/", "/rooms/"].map((path) => [
        path,
        {
          target: process.env.VOICE_SERVER_DEV_URL || "http://localhost:8787",
          ws: true,
        },
      ]),
    ),
  },
  chainWebpack: (config) => {
    config.plugin("copy").tap(([options]) => {
      options.patterns.push(
        {
          from: path.join(noiseSuppressor, "rnnoise/workletProcessor.js"),
          to: "voice/rnnoiseWorklet.js",
        },
        { from: path.join(noiseSuppressor, "rnnoise.wasm"), to: "voice/" },
        { from: path.join(noiseSuppressor, "rnnoise_simd.wasm"), to: "voice/" },
      );
      return [options];
    });
  },
};
