import { createElement } from "react";
import { toast } from "sonner";
import { expect, it, vi } from "vitest";
import { closePlain } from "@/components/toaster";

vi.stubGlobal("requestAnimationFrame", () => 0);
const open = () => toast.getToasts().map((t) => t.id).sort();
it("a click outside closes every plain notice, and leaves the ones that ask something", () => {
  toast.success("Python is in Lectures", { id: "plain-1", duration: 12_000 }); toast.error("Couldn’t send that.", { id: "plain-2" }); toast("Kept on this computer", { id: "plain-3", description: "Upload it any time." });
  toast("Sharing stopped", { id: "ask", action: { label: "Share again", onClick: () => {} } }); toast.custom(() => createElement("p", null, "Battle?"), { id: "card" }); toast.loading("Sending", { id: "busy" });
  expect(open()).toHaveLength(6); closePlain(); expect(open()).toEqual(["ask", "busy", "card"]);
});
