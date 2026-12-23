/** Shared by the page, which runs on the server, and its cards, which run in the browser. */
export type EnquiryKind = "student" | "company";
export type EnquiryStatus = "pending" | "contacted" | "resolved";
export interface EnquiryView { id: string; kind: EnquiryKind; name: string; place: string; phone: string; email: string; message: string; roles: string; openings: number | null; status: EnquiryStatus; notes: string; at: string; addedBy: string }
export const STATUS: [EnquiryStatus, string][] = [["pending", "To call"], ["contacted", "Contacted"], ["resolved", "Done"]];
