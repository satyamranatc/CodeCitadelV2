import { trackHref, TRACKS, type WebTrack } from "@/lib/data-lab";
import { Choices } from "./ui";

/** Building web pages has three parts: how a page looks, what it does, and how to build a big one from small parts. This leads from one to the next. */
export const WebChoices = ({ on, student }: { on: "design" | WebTrack; /** A teacher who looks at what students see stays there. */ student?: boolean }) => <Choices label="Web development" items={([["design", "/design", "HTML and CSS"], ...(["javascript", "react"] as const).map((t) => [t, trackHref(t), TRACKS[t].name] as const)] as const).map(([k, href, label]) => ({ href: `${href}${student ? "?as=student" : ""}`, on: on === k, label }))} />;
