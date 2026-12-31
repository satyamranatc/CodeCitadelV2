import { Panel } from "@/components/ui";

export default function ExamResultsLoading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading exam analytics">
      <div className="h-14 rounded-2xl border border-line bg-surface" />
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Panel key={i} className="space-y-3 p-5">
            <div className="h-3 w-24 rounded bg-sunken" />
            <div className="h-8 w-20 rounded bg-sunken" />
            <div className="h-3 w-36 rounded bg-sunken" />
          </Panel>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel className="h-64 p-5 lg:col-span-7" />
        <Panel className="h-64 p-5 lg:col-span-5" />
      </div>
      <Panel className="h-56 p-5" />
    </div>
  );
}
