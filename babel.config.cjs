/**
 * Babel 转译配置
 * 说明：
 * 1. 这里把前端脚本转成兼容性更高的 ES5 语法。
 * 2. 目标包含旧版浏览器，尽量避免“语法不支持导致白屏”。
 */
module.exports = {
  presets: [
    [
      "@babel/preset-env",
      {
        // 目标设为 IE11，覆盖范围更广。
        targets: {
          ie: "11"
        },
        // 不做模块转换，保持普通脚本形态。
        modules: false
      }
    ]
  ]
};
