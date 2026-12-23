import type { Chart, Grid } from "./notes-types";

/** What one cell of a notebook showed: printed words, tables, a chart, or the error it stopped with. */
export interface CellOut { text: string; error: string; grids: Grid[]; note: string; chart: { data: string; w: number; h: number } | null }
export type { Chart };

/**
 * Runs cells the way a notebook does: the last line shows its value, a table stays a table and a chart becomes a picture.
 * The same lines run when the notes are built and when a reader presses Run, so both always show the same thing.
 */
export const CORE = `import ast, io, json, base64, contextlib, traceback, sys, warnings
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd
import numpy as np
warnings.simplefilter("ignore")
plt.show = lambda *a, **k: None
def _flat(x): return ", ".join(_flat(i) for i in x if str(i) != "") if isinstance(x, tuple) else str(x.date()) if isinstance(x, pd.Timestamp) and x == x.normalize() else str(x)
def _words(s): return [w.strip() for w in s.reset_index(drop=True).to_string(index=False, header=False).split("\\n")] if len(s) else []
def _grid(o):
    one = isinstance(o, pd.Series)
    f = o.to_frame(o.name if o.name is not None else "") if one else o
    rows, cols = f.shape
    cut = rows > 14
    part = pd.concat([f.head(5), f.tail(5)]) if cut else f
    names = [n for n in f.index.names if n is not None]
    body = [_words(part.iloc[:, i]) for i in range(cols)]
    body = [c if len(c) == len(part) else [str(v) for v in part.iloc[:, i]] for i, c in enumerate(body)]
    lines = [[_flat(i), *[c[r] for c in body]] for r, i in enumerate(part.index)]
    if cut: lines.insert(5, ["..."] * (cols + 1))
    return {"head": [", ".join(map(str, names)), *[_flat(c) for c in f.columns]], "rows": lines}, (f"{rows:,} rows" + ("" if one else f", {cols} columns") + ". The first and the last five are shown.") if cut else ""
def cell(setup, before, code, kind):
    plt.close("all"); matplotlib.rcdefaults(); matplotlib.use("Agg")
    grids, notes, out, error = [], [], io.StringIO(), ""
    def display(*things):
        for t in things:
            if isinstance(t, (pd.DataFrame, pd.Series)):
                g, n = _grid(t); grids.append(g); notes.append(n)
            else: print(t)
    ns = {"__name__": "__main__", "display": display}
    def run(src, name):
        tree, last = ast.parse(src, name), None
        if tree.body and isinstance(tree.body[-1], ast.Expr): last = ast.Expression(tree.body.pop().value)
        exec(compile(tree, name, "exec"), ns)
        return eval(compile(last, name, "eval"), ns) if last else None
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            run(setup, "setup")
            for b in before: run(b, "before"); plt.close("all"); grids.clear(); notes.clear()
        with contextlib.redirect_stdout(out):
            v = run(code, "cell")
            if isinstance(v, (pd.DataFrame, pd.Series)): display(v)
            elif v is not None and not type(v).__module__.startswith("matplotlib") and not (plt.get_fignums() and isinstance(v, (list, tuple, np.ndarray))): print(v if isinstance(v, (np.generic, str)) else repr(v))
    except BaseException as e:
        error = f"{type(e).__name__}: {e}".strip().split("\\n")[0]
    chart = None
    if plt.get_fignums() and not error:
        b, fig = io.BytesIO(), plt.gcf()
        fig.savefig(b, format=kind, dpi=150, bbox_inches="tight", pad_inches=0.15, facecolor="white")
        b.seek(0); h, w = plt.imread(b, format=kind).shape[:2]
        chart = {"data": base64.b64encode(b.getvalue()).decode(), "w": w, "h": h}
    return {"text": out.getvalue().rstrip()[:20000], "error": error, "grids": grids, "note": " ".join(n for n in notes if n), "chart": chart}
`;
const str = JSON.stringify;
/** One cell for the compiler on the page. `mark` is new each time, so the answer is found among whatever else is printed. */
export const cellScript = (setup: string, before: string[], code: string, mark: string) => `${CORE}
print("\\n${mark} " + base64.b64encode(json.dumps(cell(${str(setup)}, ${str(before)}, ${str(code)}, "png")).encode()).decode())`;
/** Null means the program never got as far as answering. */
export function readCell(stdout: string, mark: string): CellOut | null {
  const line = stdout.split("\n").find((l) => l.startsWith(`${mark} `));
  try { return line ? (JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(line.slice(mark.length + 1).trim()), (c) => c.charCodeAt(0)))) as CellOut) : null; } catch { return null; }
}
