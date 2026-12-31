import { Bell, MessageCircle, Users } from "@/components/icons";
import type { Metadata } from "next";
import { isValidObjectId } from "mongoose";
import { JoinToPost } from "@/components/class-forms";
import { Feed, PeopleRow, TeacherList } from "@/components/community";
import { WinnerRow } from "@/components/winners";
import { winners } from "@/server/leaderboard";
import { InView } from "@/components/in-view";
import Link from "@/components/link";
import { RoadArt } from "@/components/roadmap-art";
import { cx, Empty, PageHeader } from "@/components/ui";
import { PICK, PICKS } from "@/lib/picks";
import { KIND, kindFor, KINDS, PUBLIC_KINDS } from "@/lib/post-kinds";
import { DOMAIN_META, REFLECTION_DOMAINS } from "@/lib/reflections";
import { isManagementRole, isStaffRole } from "@/lib/rbac";
import { allTeachers, feed, followingPeople, openCommunity, placementMeta, unreadCount } from "@/server/community";
import { needsClass } from "@/server/once";
export const metadata: Metadata = { title: "Community" };
const TABS = [["all", "Everyone"], ["ideas", "Ideas"], ["picks", "Recommendations"], ["teachers", "Teachers"], ["following", "Following"], ["saved", "Saved"], ["placement", "Placement"]] as const;
/** What these say to the people who do the posting there. */
const EMPTY_STAFF: Partial<typeof EMPTY> = {
  teachers: ["Nothing from teachers yet", "Share a tip, some news or an answer, and it will show up here."],
  all: ["Start it off", "Share some news, a tip or something useful for the students."],
};
/** What all the teachers recommend. The pill row chooses the kind. */
const picksUrl = (type?: string) => `/community?tab=picks${type ? `&type=${type}` : ""}`;
const ideasUrl = (domain?: string) => `/community?tab=ideas${domain ? `&domain=${domain}` : ""}`;
const EMPTY = {
  ideas: ["No reflections here yet", "Aethria’s Ideas Worth Thinking About — inspired by our recommendation library — will appear here."],
  placement: ["No placement updates yet", "Hiring drives, and who got selected, show up here. The institute posts them."],
  teachers: ["Nothing from teachers yet", "Tips, news and answers from your teachers will collect here."],
  picks: ["No recommendations yet", KIND.pick.none],
  all: ["Start it off", "Share something you built, a doubt you solved or what you learnt today."],
  following: ["Nothing here yet", "Follow a few people or groups and their posts will show up here."],
  saved: ["Nothing saved yet", "Save a post to find it here later. Only you can see this list."],
};

export default async function Community({ searchParams }: PageProps<"/community">) {
  const user = await openCommunity(), sp = await searchParams;
  const tag = typeof sp.tag === "string" ? sp.tag.slice(0, 30) : "";
  const by = typeof sp.by === "string" && isValidObjectId(sp.by) ? sp.by : "";
  const company = typeof sp.company === "string" ? sp.company.trim().slice(0, 120) : "";
  const subject = typeof sp.subject === "string" ? sp.subject.trim().slice(0, 100) : "";
  const tab = TABS.find(([t]) => t === sp.tab)?.[0] ?? "all", kind = KINDS.find((k) => k === sp.kind), start = KINDS.find((k) => k === sp.write);
  const isPicks = tab === "picks" && !tag && !by && !kind, type = isPicks ? PICKS.find((t) => t === sp.type) : undefined;
  const isIdeas = tab === "ideas" && !tag && !by && !kind, domain = isIdeas ? REFLECTION_DOMAINS.find((d) => d === sp.domain) : undefined;
  const query: Record<string, string> = tag ? { tag } : by ? { by } : kind ? { kind } : { tab, ...(tab === "placement" && company ? { company } : {}), ...(tab === "placement" && subject ? { subject } : {}), ...(type && { type }), ...(domain && { domain }) };
  const listed = tab === "teachers" && !tag && !by && !kind;
  const isPlacementTab = tab === "placement" && !tag && !by && !kind;
  const [first, following, teachers, pMeta, best, unread, noClass] = await Promise.all([
    feed(user, query),
    followingPeople(user.id),
    listed ? allTeachers(user) : [],
    isPlacementTab || isManagementRole(user.role) || user.role === "admin" ? placementMeta() : Promise.resolve({ companies: [], subjects: [], allSubjects: [] }),
    tab === "all" && !tag && !by && !kind ? winners().catch(() => null) : null,
    unreadCount(user.id),
    needsClass(user),
  ]);
  const canPostPlacement = isManagementRole(user.role) || user.role === "admin";
  const staff = isStaffRole(user.role), empty = (staff && EMPTY_STAFF[tab]) || (canPostPlacement && tab === "placement" ? ["No placement updates yet", "Share the first hiring drive or selection."] : EMPTY[tab]);
  const chosen = by ? following.find((p) => p.id === by) : null;
  const canPostHere = !tag && !by && tab !== "saved" && tab !== "picks" && tab !== "ideas" && (tab === "placement" ? canPostPlacement : tab !== "teachers" || isStaffRole(user.role));
  const placementUrl = (next: { company?: string; subject?: string }) => {
    const params = new URLSearchParams({ tab: "placement" });
    if (next.company) params.set("company", next.company);
    if (next.subject) params.set("subject", next.subject);
    return `/community?${params.toString()}`;
  };
  return (
    <div className="max-sm:[&>header]:mb-5 max-sm:[&>header]:flex-nowrap max-sm:[&>header]:items-center max-sm:[&>header>div:last-child]:flex-nowrap">
      <PageHeader title={tag ? `#${tag}` : "Community"} art={<RoadArt name="network" />}><Link href="/community/groups" aria-label="Groups" className="grid size-11 place-items-center rounded-full border border-line bg-surface lg:hidden"><Users className="size-5" /></Link><Link href="/messages" aria-label="Messages" className="grid size-11 place-items-center rounded-full border border-line bg-surface lg:hidden"><MessageCircle className="size-5" /></Link><Link href="/community/activity" aria-label={unread ? "Activity, something new" : "Activity"} className="relative grid size-11 place-items-center rounded-full border border-line bg-surface lg:hidden"><Bell className="size-5" />{unread > 0 && <span aria-hidden className="absolute top-2.5 right-2.5 size-2.5 rounded-full border-2 border-surface bg-danger" />}</Link></PageHeader>
      {tag ? <p className="-mt-4 mb-5"><Link href="/community" className="tap font-medium text-brand-strong hover:underline">See all posts</Link></p>
        : <><PeopleRow me={{ id: user.id, name: user.name, photo: user.photo }} following={following} selectedBy={by} canPost={!noClass} />
          {best && <WinnerRow {...best} me={user.id} />}
          {chosen && <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-soft px-4 py-2.5 text-sm"><span>Showing posts by <strong className="font-semibold">{chosen.name}</strong></span><span className="flex items-center gap-3"><Link href={`/community/people/${chosen.id}`} className="tap font-medium text-brand-strong hover:underline">View profile</Link><Link href="/community" className="font-medium text-muted hover:text-ink">Show all</Link></span></div>}
          <InView on={by ? "" : tab} aria-label="Posts to show" className="mb-5 flex overflow-x-auto border-b border-line [scrollbar-width:none] max-sm:-mx-4 max-sm:fade-x max-sm:px-4">{TABS.map(([t, label]) => <Link key={t} href={t === "all" ? "/community" : `/community?tab=${t}`} aria-current={!by && t === tab ? "page" : undefined} className={cx("flex min-h-11 flex-1 shrink-0 items-center justify-center px-2 border-b-2 font-medium whitespace-nowrap transition-colors", !by && t === tab ? "border-brand text-brand-strong" : "border-transparent text-muted hover:text-ink")}>{label}</Link>)}</InView>
          {isIdeas && (
            <div className="mb-5 space-y-3">
              <div className="rounded-2xl border border-line bg-surface px-4 py-3.5">
                <p className="text-sm font-semibold text-ink">Ideas Worth Thinking About</p>
                <p className="mt-0.5 text-sm text-muted">Original reflections by Aethria across engineering, philosophy, science, civilization and human understanding — grounded in our recommendation library.</p>
              </div>
              <nav aria-label="Intellectual domain" className="max-sm:fade-x -mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
                {[undefined, ...REFLECTION_DOMAINS].map((d) => (
                  <Link key={d ?? "all"} href={ideasUrl(d)} scroll={false} aria-current={d === domain ? "true" : undefined} className={cx("inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-medium transition-colors", d === domain ? "bg-brand-soft text-brand-strong" : "bg-surface text-muted hover:text-ink")}>
                    {d ? DOMAIN_META[d].name : "All domains"}
                  </Link>
                ))}
              </nav>
            </div>
          )}
          {isPicks && <nav aria-label="Kind of recommendation" className="max-sm:fade-x -mx-4 mb-5 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">{[undefined, ...PICKS].map((t) => <Link key={t ?? "all"} href={picksUrl(t)} scroll={false} aria-current={t === type ? "true" : undefined} className={cx("inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-medium transition-colors", t === type ? "bg-brand-soft text-brand-strong" : "bg-surface text-muted hover:text-ink")}>{t ? PICK[t].many : "All"}</Link>)}</nav>}
          {tab === "all" && !by && <nav aria-label="Kind of post" className="max-sm:fade-x -mx-4 mb-5 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">{[undefined, ...PUBLIC_KINDS].map((k) => <Link key={k ?? "all"} href={k ? `/community?kind=${k}` : "/community"} scroll={false} aria-current={k === kind ? "true" : undefined} className={cx("inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-medium transition-colors", k === kind ? "bg-brand-soft text-brand-strong" : "bg-surface text-muted hover:text-ink")}>{k ? KIND[k].many : "All"}</Link>)}</nav>}
          {isPlacementTab && [["Company", company, pMeta.companies, (c?: string) => placementUrl({ subject, ...(c && { company: c }) })], ["Subject", subject, pMeta.subjects, (x?: string) => placementUrl({ company, ...(x && { subject: x }) })]].map((row) => { const [name, on, all, to] = row as [string, string, string[], (x?: string) => string]; return all.length > 1 && (
            <nav key={name} aria-label={name} className="max-sm:fade-x -mx-4 mb-3 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">{["", ...all].map((x) => { const here = x.toLowerCase() === on.toLowerCase(); return <Link key={x} href={to(x)} scroll={false} aria-current={here ? "true" : undefined} className={cx("inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-medium transition-colors", here ? "bg-brand-soft text-brand-strong" : "bg-surface text-muted hover:text-ink")}>{x || (name === "Company" ? "Every company" : "Every subject")}</Link>; })}</nav>); })}</>}
      {teachers.length > 0 && <TeacherList list={teachers} me={user.id} />}
      {canPostHere && noClass && <JoinToPost className="mb-4" />}
      <Feed key={`${tag || by || kind || tab}:${company}:${subject}:${type ?? ""}:${domain ?? ""}`} role={user.role} recommend={isPicks && staff} start={tab === "placement" ? "placement" : (start ?? kind)} lockedKind={tab === "placement" ? "placement" : undefined} canPostPlacement={canPostPlacement} placementSubjects={pMeta.allSubjects} first={first} query={query} name={user.name} photo={user.photo} canPost={canPostHere && !noClass} grid={tab === "saved"} empty={<Empty title={tag ? "No posts about this yet" : chosen ? `No posts from ${chosen.name.split(" ")[0]} yet` : domain ? `No ${DOMAIN_META[domain].name} reflections yet` : type ? PICK[type].none : (company || subject) ? "Nothing for this yet" : kind ? `No ${KIND[kind].many.toLowerCase()} yet` : empty[0]!}>{tag ? `Use #${tag} in a post and it will show up here.` : chosen ? "Check back later or clear the filter to see everyone's posts." : isPicks && staff ? "Share the first one. A title and one line on why is enough." : domain ? "Explore another domain or check back when Aethria publishes the next reflection." : type ? KIND.pick.none : (company || subject) ? "Pick another company or subject." : kind ? kindFor(kind, user.role).none : empty[1]}</Empty>} />
    </div>
  );
}
