/** The shape of the page that is coming, so nothing jumps when it arrives. */
export default function Loading() {
  return (
    <div role="status" className="animate-pulse"><span className="sr-only">Loading attendance</span>
      <div className="flex items-center gap-5"><div className="size-14 rounded-2xl bg-line sm:size-18" /><div className="h-9 w-48 rounded-lg bg-line" /></div>
      <div className="mt-8 h-12 w-80 max-w-full rounded-xl bg-line" /><div className="mt-3 h-11 rounded-lg bg-line" />
      <div className="mt-6 h-56 rounded-2xl border border-line bg-surface" /><div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-28 rounded-2xl border border-line bg-surface max-sm:h-20" />)}</div>
      <div className="mt-10 h-96 rounded-2xl border border-line bg-surface" />
    </div>
  );
}
