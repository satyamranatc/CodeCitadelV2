const IN = "codecitadel:in";
/** Whether somebody signed in was last seen in this browser. Only a hint, so that public pages don't ask the server for strangers. */
export const known = () => { try { return localStorage.getItem(IN) === "1"; } catch { return false; } };
export const know = (on: boolean) => { try { if (on) localStorage.setItem(IN, "1"); else localStorage.removeItem(IN); } catch { /* Then notes and practice pages aren't counted. */ } };
