import Document, { Html, Head, Main, NextScript } from "next/document";
import { config } from "../lib/config";
import { htmlLang } from "../lib/i18n";

export default class MyDocument extends Document {
  render() {
    return (
      <Html lang={htmlLang(config.language)} data-theme={config.theme} data-color-scheme={config.colorScheme}>
        <Head />
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}
