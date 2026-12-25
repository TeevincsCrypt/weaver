import type { NextConfig } from "next";

const config: NextConfig = {
  serverExternalPackages: ["@napi-rs/canvas", "@ffmpeg-installer/ffmpeg", "sarvamai"],
  // The encoder binary and the fonts are read from disk at run time, so they
  // have to be shipped with the functions that use them.
  outputFileTracingIncludes: {
    "/api/video": ["./assets/fonts/**", "./node_modules/@ffmpeg-installer/linux-x64/**", "./node_modules/@napi-rs/canvas-linux-x64-gnu/**"],
    "/api/narrate": ["./node_modules/@ffmpeg-installer/linux-x64/**"],
  },
};

export default config;
