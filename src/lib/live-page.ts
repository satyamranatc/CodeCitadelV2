/**
 * The page behind a live example in the HTML and CSS notes. Nothing in it can run or load anything but our own pictures: the frame has no
 * scripts, and its own rules say no to the rest. A link would replace the example with another page, so links open "in a new tab", which
 * the frame doesn't allow either. Only jumps inside the example work.
 */
export const livePage = (html: string, css = "", raw?: boolean) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'"><base target="_blank">${raw ? "" : "<style>:where(html){font-family:system-ui,sans-serif;line-height:1.5;color:#1f2937}:where(body){margin:16px}</style>"}${css ? `<style>${css.replace(/<\/style/gi, "")}</style>` : ""}</head><body>${html.replace(/<script[\s\S]*?(<\/script>|$)/gi, "").replace(/<(meta|base)\b[^>]*>/gi, "").replace(/\shref="#/g, ' target="_self" href="#')}</body></html>`;
/** The widths a responsive example can be seen at. */
export const SIZES: [name: string, width: number][] = [["Phone", 360], ["Tablet", 720], ["Laptop", 1080]];
/** What every React example, and every page of the JavaScript practice, looks like before its own CSS: calm, and the same buttons and fields everywhere, so that the code can be about React. */
export const PAGE_CSS = ":where(html){font-family:system-ui,sans-serif;line-height:1.5;color:#1f2937}:where(body){margin:0;padding:16px;box-sizing:border-box}:where(*){box-sizing:border-box}:where(h1,h2,h3,p,ul){margin:0 0 10px}:where(h1,h2,h3){line-height:1.25}:where(button){font:inherit;font-weight:600;min-height:40px;padding:6px 16px;border-radius:10px;border:1px solid #b9c8cc;background:#fff;color:#1f2937;cursor:pointer;margin:0 8px 8px 0}:where(button:hover){background:#f1f6f6}:where(button:disabled){opacity:.5;cursor:default}:where(input,select,textarea){font:inherit;padding:8px 12px;border-radius:10px;border:1px solid #7d9095;margin:0 8px 8px 0;max-width:100%}:where(input[type=checkbox],input[type=radio]){accent-color:#006d6d;margin:0 6px 0 0}:where(label){display:inline-block}:where(:focus-visible){outline:3px solid #7fc4c4;outline-offset:2px}";
const safe = (js: string) => js.replace(/<\/script/gi, "<\\/script");
/**
 * The page behind a React example. `react` is public/react-live.js as text, `js` is the example, already turned from JSX into JavaScript.
 * It runs in a frame with an origin of its own, so it can't see the reader's cookies or our page, and its rules let it load nothing.
 * It only tells the page around it how tall it is.
 */
export const appPage = (js: string, css = "", react = "") => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:"><style>${PAGE_CSS}</style><style>${css.replace(/<\/style/gi, "")}</style></head><body><div id="root"></div><script>${safe(react)}</script><script>(()=>{const exports={},module={exports},require=(n)=>{const m=window.liveModules[n];if(!m)throw new Error("This example can't load "+n);return m};
(()=>{${safe(js)}
})();
const App=exports.default,{createRoot}=require("react-dom/client"),{createElement}=require("react");createRoot(document.getElementById("root")).render(createElement(App));
const tell=()=>parent.postMessage({tall:Math.ceil(document.body.getBoundingClientRect().height)},"*");new ResizeObserver(tell).observe(document.body);tell()})()</script></body></html>`;
