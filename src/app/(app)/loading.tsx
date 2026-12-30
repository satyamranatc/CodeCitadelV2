export default function Loading() {
  return <div role="status" className="animate-pulse"><span className="sr-only">Loading</span><div className="h-9 w-56 rounded-lg bg-line" /><div className="mt-8 h-36 rounded-2xl bg-line" /><div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-44 rounded-2xl border border-line bg-surface" />)}</div></div>;
}
