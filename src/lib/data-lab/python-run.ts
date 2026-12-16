import { DATASETS } from "./datasets";
import type { CheckItem, PythonTask } from ".";

export interface TableOutput { kind: "dataframe" | "series"; columns: string[]; indexName: string; rows: { index: string; values: string[] }[]; shape: [number, number]; truncated: boolean }
export interface PythonRun { text: string; error: string; table: TableOutput | null; chart: string | null; checks: CheckItem[] | null }

const str = JSON.stringify;
/** Runs cells the way a notebook does: the last line shows its value, a table stays a table, and a chart becomes a picture. `mark` is new each time, so a program can't print a result of its own making. */
export function pythonScript(task: Pick<PythonTask, "dataset" | "plot" | "fresh" | "check">, before: string[], cell: string, mark: string, judge: boolean) {
  const { csv, filename } = DATASETS[task.dataset];
  return `import ast, io, json, base64, contextlib, traceback
import numpy as np
import pandas as pd
${task.plot ? "import matplotlib\nmatplotlib.use('Agg')\nimport matplotlib.pyplot as plt\nplt.show = lambda *a, **k: None" : "plt = None"}
_CSV = ${str(csv)}
ns = {'__name__': '__main__', 'pd': pd, 'np': np${task.plot ? ", 'plt': plt" : ""}}
if _CSV:
    with open(${str(filename || "data.csv")}, 'w', encoding='utf-8') as _f:
        _f.write(_CSV)
${task.fresh ? "" : "    ns['df'] = pd.read_csv(io.StringIO(_CSV))"}
def _say(kind, value):
    print('\\n${mark} ' + kind + ' ' + base64.b64encode(json.dumps(value).encode()).decode())
def _cell(v):
    try:
        if pd.isna(v): return 'NaT' if v is pd.NaT else 'NaN'
    except (TypeError, ValueError): pass
    return str(v)
def _table(o):
    if not isinstance(o, (pd.DataFrame, pd.Series)): return None
    f = o.head(30) if isinstance(o, pd.DataFrame) else o.head(30).to_frame(str(o.name) if o.name is not None else 'value')
    return {'kind': 'dataframe' if isinstance(o, pd.DataFrame) else 'series', 'columns': [str(c) for c in f.columns], 'indexName': str(f.index.name or ''), 'rows': [{'index': str(i), 'values': [_cell(v) for v in r]} for i, r in zip(f.index, f.astype(object).itertuples(index=False, name=None))], 'shape': [int(o.shape[0]), int(o.shape[1]) if o.ndim == 2 else 1], 'truncated': len(o) > 30}
def _run(src, name):
    tree, last = ast.parse(src, name), None
    if tree.body and isinstance(tree.body[-1], ast.Expr):
        last = ast.Expression(tree.body.pop().value)
    exec(compile(tree, name, 'exec'), ns)
    return eval(compile(last, name, 'eval'), ns) if last else None
_out, _last, _err, _old, _seen = io.StringIO(), None, '', io.StringIO(), []
try:
    for _src in ${str(before)}:
        with contextlib.redirect_stdout(_old):
            _seen.append(_run(_src, 'an earlier cell'))${task.plot ? "\n        plt.close('all')" : ""}
    with contextlib.redirect_stdout(_out):
        _last = _run(${str(cell)}, 'this cell')
except SyntaxError as e:
    _err = f"{'In an earlier cell, line' if e.filename == 'an earlier cell' else 'Line'} {e.lineno}: {type(e).__name__}: {e.msg}"
except BaseException as e:
    _at = [f for f in traceback.extract_tb(e.__traceback__) if f.filename in ('this cell', 'an earlier cell')]
    _err = (f"{'In an earlier cell, line' if _at[-1].filename == 'an earlier cell' else 'Line'} {_at[-1].lineno}: " if _at else '') + f"{type(e).__name__}: {e}"
_text = _out.getvalue()
if _last is not None and _table(_last) is None${task.plot ? " and not type(_last).__module__.startswith('matplotlib') and not isinstance(_last, (list, tuple))" : ""}:
    _text += (str(_last) if isinstance(_last, np.generic) else repr(_last)) + '\\n'
_say('text', _text[:20000])
if _err: _say('error', _err[:2000])
if _table(_last): _say('table', _table(_last))
${task.plot ? `if plt.get_fignums():
    _img = io.BytesIO()
    plt.gcf().savefig(_img, format='png', dpi=110, bbox_inches='tight')
    _say('chart', base64.b64encode(_img.getvalue()).decode())` : ""}
${judge ? `def same(a, b):
    try:
        if isinstance(b, pd.DataFrame):
            pd.testing.assert_frame_equal(a.reset_index(drop=True), b.reset_index(drop=True), check_dtype=False, check_names=False, check_index_type=False)
        elif isinstance(b, pd.Series):
            if pd.api.types.is_datetime64_any_dtype(b): return list(pd.to_datetime(a)) == list(b)
            pd.testing.assert_series_equal(a, b, check_dtype=False, check_names=False, check_index_type=False)
        elif isinstance(b, np.ndarray): return np.shape(a) == b.shape and bool(np.allclose(a, b))
        else: return bool(a == b)
        return True
    except Exception: return False
def shown(x):
    flat = lambda t: ' '.join(str(t).split())
    return any(type(o) is type(x) and same(o, x) and list(o.index) == list(x.index) for o in [*_seen, _last]) or any(flat(t) in flat(_old.getvalue() + _out.getvalue()) for t in (x, x.to_string(), x.to_string(index=False)))
if not _err:
    _ns = {'pd': pd, 'np': np, 'plt': plt, 'df': ns.get('df'), 'raw': pd.read_csv(io.StringIO(_CSV)) if _CSV else None, 'user_ns': ns, 'same': same, 'shown': shown, 'checks': []}
    try:
        exec(compile(${str(task.check)}, 'check', 'exec'), _ns)
        _say('checks', [{'label': str(c['label']), 'ok': bool(c['ok']), 'note': str(c.get('note', ''))} for c in _ns['checks']])
    except Exception as e:
        _say('checks', [{'label': 'answer has the right shape', 'ok': False, 'note': f'It could not be checked: {type(e).__name__}. Read the question again and look at what answer holds.'}])` : ""}
`;
}

const read = (s: string): unknown => { try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)))); } catch { return null; } };
/** Null means the program never got as far as reporting, so nobody is marked wrong for a bad connection. */
export function readPython(stdout: string, stderr: string, mark: string): PythonRun | null {
  const said = new Map<string, unknown>();
  for (const line of stdout.split("\n")) { const [m, kind, value] = line.trim().split(" "); if (m === mark && kind && value) said.set(kind, read(value)); }
  if (!said.has("text")) return stderr.trim() ? { text: "", error: /MemoryError|Killed|timed? ?out/i.test(stderr) ? "It ran for too long or used too much memory, so it was stopped." : stderr.trim().split("\n").at(-1)!, table: null, chart: null, checks: null } : null;
  return { text: String(said.get("text") ?? "").replace(/\s+$/, ""), error: String(said.get("error") ?? ""), table: (said.get("table") as TableOutput) ?? null, chart: (said.get("chart") as string) ?? null, checks: (said.get("checks") as CheckItem[]) ?? null };
}
