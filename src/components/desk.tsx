import type { ReactNode } from "react";
import { can } from "@/lib/rbac";
import type { ReadyUser } from "@/lib/session";
import { Tabs } from "./client";
import { RoadArt } from "./roadmap-art";
import { PageHeader } from "./ui";

/** The top of the student desk. Management and The Architect have three parts in it. A teacher only has the announcements, so there is nothing to choose between. */
export function DeskHead({ user, lead, children }: { user: ReadyUser; lead: string; children?: ReactNode }) {
  const office = can(user, "letters:manage");
  return (
    <>
      <PageHeader title={office ? "Student desk" : "Announcements"} art={<RoadArt name={office ? "letterbox" : "horn"} />} lead={lead}>{children}</PageHeader>
      {office && <Tabs items={[{ href: "/desk", label: "Overview" }, { href: "/desk/inbox", label: "Inbox" }, { href: "/desk/announcements", label: "Announcements" }]} />}
    </>
  );
}
