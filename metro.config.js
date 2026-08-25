// Learn more https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The ONNX models ship inside the bundle and are handed to onnxruntime as file
// paths, so Metro has to treat them as assets rather than source.
config.resolver.assetExts = [...config.resolver.assetExts, 'onnx'];

module.exports = config;
