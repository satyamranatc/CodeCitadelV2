import { buttonClass } from "./ui";

/** Attendance as a file. These are plain links, because a page link would fetch the whole file in advance. Without a month, one class gives every month on its own tab. */
export function FileButtons({ month, teacher, cls, csv = true }: { month?: string; teacher?: string; cls?: string; csv?: boolean }) {
  const to = (as: "xlsx" | "csv") => `/api/attendance/file?${new URLSearchParams({ as, ...(month && { month }), ...(teacher && { teacher }), ...(cls && { class: cls }) })}`;
  return <div className="flex flex-wrap gap-2"><a href={to("xlsx")} download className={buttonClass("secondary")}>Download Excel</a>{csv && <a href={to("csv")} download className={buttonClass("secondary")}>Download CSV</a>}</div>;
}
