export default function Loading() {
  return <div role="status" className="animate-pulse"><span className="sr-only">Loading</span><div className="h-8 w-56 rounded-lg bg-line" /><div className="mt-8 space-y-3">{[0, 1, 2, 3].map((i) => <div key={i} className="h-20 rounded-xl bg-sunken" />)}</div></div>;
}
