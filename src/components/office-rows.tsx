import { fmtAgo } from "@/lib/format";
import { isUrgent, waitsForOffice, type OfficeLetter } from "@/lib/letters";
import { LetterMark, LetterTags, StateBadge } from "./letters";
import { Badge, List, Row } from "./ui";

/** Letters in the office's list: who wrote, about what, and whether somebody has to answer. */
export const OfficeRows = ({ rows }: { rows: OfficeLetter[] }) => (
  <List>{rows.map((l) => {
    const again = waitsForOffice(l) && l.steps.at(-1)?.office === false;
    return <Row key={l.id} href={`/desk/inbox/${l.id}`} lead={<LetterMark kind={l.kind} />} title={l.title} sub={<><span className="block">{l.by.name}{l.by.classes[0] && `, ${l.by.classes[0]}`}</span><span className="block"><LetterTags l={l} />, {fmtAgo(l.at)}</span></>} end={<span className="flex flex-col items-end gap-1">{isUrgent(l) && <Badge tone="danger">Urgent</Badge>}{again && <Badge tone="warn">Wrote again</Badge>}<StateBadge state={l.state} office /></span>} />;
  })}</List>
);
