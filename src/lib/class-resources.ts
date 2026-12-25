/** What the Resources tab of a class shows. Shared by the page and the server. */
export const RESOURCE_TYPES = { pdf: "PDFs", image: "Images", doc: "Files", video: "Videos", link: "Links" } as const;
export type ResourceType = keyof typeof RESOURCE_TYPES;
export interface SharedResource {
  key: string; type: ResourceType; title: string; about: string; /** Where it opens. Empty when it can only be saved. */ url: string; /** Where it is downloaded from. Links have none. */ save?: string;
  video?: string; at: string; by: string; note: string;
}
/** Every word has to be somewhere: in its name, what it is, who shared it or what they wrote with it. */
export function findResources(all: SharedResource[], words: string, type: ResourceType | "all") {
  const w = words.toLowerCase().split(/\s+/).filter(Boolean);
  return all.filter((r) => (type === "all" || r.type === type) && w.every((x) => `${r.title} ${r.about} ${r.by} ${r.note}`.toLowerCase().includes(x)));
}
