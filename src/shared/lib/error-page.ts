import { LANGUAGE_IDS, type Language } from "@/shared/i18n/core";
import { translateIn } from "@/shared/i18n/translate";

const KEYS = ["errorPage.title", "errorPage.text", "common.retry", "errorPage.goHome"] as const;

/** The page's text in every language, picked in the browser from the visitor's saved choice. */
function texts() {
  return Object.fromEntries(
    LANGUAGE_IDS.map((language: Language) => [
      language,
      KEYS.map((key) => translateIn(language, key)),
    ]),
  );
}

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * A plain page for when the app itself cannot render. It is shown in English first;
 * a small script switches it to the language the visitor chose (kept in local storage).
 */
export function renderErrorPage(): string {
  const [title, text, retry, home] = KEYS.map((key) => escape(translateIn("en", key)));
  const all = JSON.stringify(texts()).replace(/</g, "\\u003c");
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${title}</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body { font: 15px/1.5 system-ui, -apple-system, sans-serif; background: #fafafa; color: #111; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      .card { max-width: 28rem; width: 100%; text-align: center; padding: 2rem; }
      h1 { font-size: 1.25rem; margin: 0 0 0.5rem; }
      p { color: #4b5563; margin: 0 0 1.5rem; }
      .actions { display: flex; gap: 0.5rem; justify-content: center; flex-wrap: wrap; }
      a, button { padding: 0.5rem 1rem; border-radius: 0.375rem; font: inherit; cursor: pointer; text-decoration: none; border: 1px solid transparent; }
      .primary { background: #111; color: #fff; }
      .secondary { background: #fff; color: #111; border-color: #d1d5db; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1 data-i="0">${title}</h1>
      <p data-i="1">${text}</p>
      <div class="actions">
        <button class="primary" data-i="2" onclick="location.reload()">${retry}</button>
        <a class="secondary" data-i="3" href="/">${home}</a>
      </div>
    </div>
    <script>
      (function () {
        try {
          var saved = JSON.parse(localStorage.getItem("ankuaru-preferences") || "null");
          var language = saved && saved.state && saved.state.language;
          var all = ${all};
          var words = all[language];
          if (!words || language === "en") return;
          document.documentElement.lang = language;
          document.title = words[0];
          document.querySelectorAll("[data-i]").forEach(function (node) {
            node.textContent = words[Number(node.getAttribute("data-i"))];
          });
        } catch (e) {}
      })();
    </script>
  </body>
</html>`;
}
