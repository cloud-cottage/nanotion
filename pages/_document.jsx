import Document, { Html, Head, Main, NextScript } from "next/document";
import { config } from "../lib/config";

export default class MyDocument extends Document {
  render() {
    return (
      <Html lang={config.language === "en" ? "en" : "zh-CN"} data-theme={config.theme} data-color-scheme={config.colorScheme}>
        <Head />
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}
