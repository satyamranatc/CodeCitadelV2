"use client";
import { useEffect, useRef, useState } from "react";
import type { LabFile } from "@/lib/labs";
import { CodeArea } from "./code-area";
import { Button, cx } from "./ui";

const HOST = "https://onecompiler.com";
type Message = { files?: LabFile[] };
const same = (a: LabFile[], b: LabFile[]) => a.length === b.length && a.every((f, i) => f.content.trim() === b[i]!.content.trim() && f.name === b[i]!.name);

/**
 * The compiler's own editor, for design practice. Its output pane stays closed because the page beside it already shows the result.
 * When it can't be reached, our simple editor takes its place. Exams never use this: pasting and leaving can't be noticed inside another site's frame.
 */
export function SandboxEditor({
  lang, files, onChange, resetKey = 0, label,
}: {
  lang: string;
  files: LabFile[];
  onChange: (files: LabFile[]) => void;
  resetKey?: number;
  label: string;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [dark, setDark] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  const [slow, setSlow] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [turn, setTurn] = useState(0);
  const [chosen, setChosen] = useState("");
  const now = useRef({ files, ready: false });
  const onChangeRef = useRef(onChange);
  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);

  // Sync dark mode with the app theme.
  useEffect(() => {
    const read = () => setDark(document.documentElement.classList.contains("dark"));
    read();
    const watch = new MutationObserver(read);
    watch.observe(document.documentElement, { attributeFilter: ["class"] });
    return () => watch.disconnect();
  }, []);

  // Re-seed editor when resetKey changes (e.g. Reset button).
  useEffect(() => {
    now.current.files = files;
    if (resetKey > 0 && now.current.ready) {
      frame.current?.contentWindow?.postMessage({ eventType: "populateCode", language: lang, files }, HOST);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-push into Monaco on explicit resetKey bumps
  }, [resetKey]);

  useEffect(() => {
    if (dark === null || fallback) return;
    const n = now.current;
    let shown: ReturnType<typeof setTimeout>;
    n.ready = false;

    const tell = (m: object) => frame.current?.contentWindow?.postMessage(m, HOST);
    const fill = setInterval(() => tell({ eventType: "populateCode", language: lang, files: n.files }), 500);
    const wait = setTimeout(() => setSlow(true), 10_000);

    const hear = (e: MessageEvent<Message>) => {
      if (e.origin !== HOST || e.source !== frame.current?.contentWindow || !e.data || typeof e.data !== "object" || !Array.isArray(e.data.files)) return;
      const incoming = e.data.files.filter((f) => typeof f?.name === "string" && typeof f.content === "string").map(({ name, content }) => ({ name, content }));
      if (!n.ready) {
        if (same(incoming, n.files)) {
          n.ready = true;
          clearInterval(fill);
          clearTimeout(wait);
          setSlow(false);
          shown = setTimeout(() => setReady(true), 500);
        }
        return;
      }
      if (incoming.length && !same(incoming, n.files)) {
        n.files = incoming;
        onChangeRef.current(incoming);
      }
    };
    window.addEventListener("message", hear);
    return () => { clearInterval(fill); clearTimeout(wait); clearTimeout(shown); window.removeEventListener("message", hear); };
  }, [dark, turn, lang, fallback]);

  if (fallback) {
    const file = files.find((f) => f.name === chosen) ?? files[0]!;
    return (
      <div className="flex h-full flex-col">
        {files.length > 1 && <div role="group" aria-label="File" className="flex shrink-0 gap-1 border-b border-line px-2 py-1">{files.map((f) => <button key={f.name} type="button" aria-pressed={f === file} onClick={() => setChosen(f.name)} className={cx("min-h-11 rounded-lg px-3 font-mono text-sm", f === file ? "bg-brand-soft text-brand-strong" : "text-muted hover:bg-sunken")}>{f.name}</button>)}</div>}
        <div className="min-h-0 flex-1"><CodeArea key={file.name} file={file.name} lang={lang === "html" ? undefined : lang} label={label} value={file.content} onChange={(v) => onChange(files.map((f) => (f === file ? { ...f, content: v } : f)))} /></div>
      </div>
    );
  }

  const params = new URLSearchParams({
    hideLanguageSelection: "true",
    hideNew: "true",
    hideTitle: "true",
    hideRun: "true",
    hideEditorOptions: "true",
    hideNewFileOption: "true",
    listenToEvents: "true",
    codeChangeEvent: "true",
    fontSize: "14",
    hideResult: "true",
    ...(dark ? { theme: "dark" } : {}),
  });
  const src = `${HOST}/embed/${lang}?${params}`;

  return (
    <div className={cx("relative h-full w-full overflow-hidden bg-surface")}>
      {dark !== null && (
        <iframe
          key={`${dark}-${turn}-${lang}`}
          ref={frame}
          src={src}
          title={label}
          allow="clipboard-read; clipboard-write"
          sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups"
          className="absolute inset-0 size-full border-0"
        />
      )}
      {!ready && (
        <div className="absolute inset-0 grid place-items-center bg-surface p-6 text-center">
          {slow ? (
            <div>
              <p className="font-medium">The editor is taking a while to open</p>
              <div className="mt-3 flex justify-center gap-2">
                <Button size="sm" onClick={() => { setReady(false); setSlow(false); setTurn((t) => t + 1); }}>Try again</Button>
                <Button size="sm" variant="secondary" onClick={() => setFallback(true)}>Use simple editor</Button>
              </div>
            </div>
          ) : (
            <p role="status" className="text-sm text-muted">Opening the editor</p>
          )}
        </div>
      )}
    </div>
  );
}
