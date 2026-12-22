import { Choices } from "./ui";

export interface TeacherOption { id: string; name: string; photo?: string }
/** The same choice on every management page: everyone, or one teacher. `url` gives the page as it looks for that teacher. */
export const TeacherPicker = ({ teachers, on, url }: { teachers: TeacherOption[]; on: string; url: (teacher: string) => string }) => teachers.length > 1 && (
  <Choices label="Teacher" items={[{ href: url(""), label: "All teachers", on: !on }, ...teachers.map((t) => ({ href: url(t.id), label: t.name, on: t.id === on }))]} />
);
/** A page address with only the choices that are set. */
export const pageUrl = (path: string, choices: Record<string, string | false | undefined>) => { const q = new URLSearchParams(Object.entries(choices).filter((e): e is [string, string] => Boolean(e[1]))); return q.size ? `${path}?${q}` : path; };
