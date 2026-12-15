"use client";
import { useEffect, useRef, useState } from "react";
import type { LabFile } from "@/lib/labs";
import { CodeArea } from "./code-area";
import { Button, cx } from "./ui";

const HOST = "https://onecompiler.com";
type Message = { files?: LabFile[] };
const same = (a: LabFile[], b: LabFile[]) => a.length === b.length && a.every((f, i) => f.content.trim() === b[i]!.content.trim() && f.name === b[i]!.name);

/**
 * Reusable Monaco sandbox editor (OneCompiler embed) used across Design practice and Exam labs.
 * Passes `hideResult=true` so the editor's own output pane is minimized whenever the host page
 * already renders its own live preview or test output. Falls back to CodeArea if offline.
 */
export function SandboxEditor({
  lang, files, onChange, resetKey = 0, hideOutput = true, hidden = false, label, fallbackFile, fallbackLine, onRun, maxLength,
}: {
  lang: string;
  files: LabFile[];
  onChange: (files: LabFile[]) => void;
  resetKey?: number;
  hideOutput?: boolean;
  hidden?: boolean;
  label: string;
  fallbackFile?: string;
  fallbackLine?: number | null;
  onRun?: () => void;
  maxLength?: number;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [dark, setDark] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  const [slow, setSlow] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [turn, setTurn] = useState(0);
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
    const first = files[0] ?? { name: fallbackFile ?? "code.txt", content: "" };
    return (
      <div className={cx("h-full", hidden && "hidden")}>
        <CodeArea
          file={fallbackFile ?? first.name}
          lang={lang === "html" ? undefined : lang}
          label={label}
          value={first.content}
          line={fallbackLine}
          onRun={onRun}
          maxLength={maxLength}
          onChange={(v) => onChange([{ ...first, content: v }, ...files.slice(1)])}
        />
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
    ...(hideOutput ? { hideResult: "true" } : {}),
    ...(dark ? { theme: "dark" } : {}),
  });
  const src = `${HOST}/embed/${lang}?${params}`;

  return (
    <div className={cx("relative h-full w-full overflow-hidden bg-surface", hidden && "hidden")}>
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
              <p className="font-medium">Editor is taking a moment to load</p>
              <div className="mt-3 flex justify-center gap-2">
                <Button size="sm" onClick={() => { setReady(false); setSlow(false); setTurn((t) => t + 1); }}>Retry</Button>
                <Button size="sm" variant="secondary" onClick={() => setFallback(true)}>Use simple editor</Button>
              </div>
            </div>
          ) : (
            <p role="status" className="text-sm text-muted">Opening editor…</p>
          )}
        </div>
      )}
    </div>
  );
}
