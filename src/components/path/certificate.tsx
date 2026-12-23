import type { CertificateState } from "@/server/certificates";
import type { PathMap } from "@/server/path";
import { ArrowRight, Check, Lock, Trophy } from "../icons";
import Link from "../link";
import { LinkButton, Meter, Panel } from "../ui";
import { CertificatePreview, DownloadCertificate } from "./certificate-client";

/** What waits at the end of a course: a marked preview until every level's test is passed, and then the certificate itself. */
export function CertificateSection({ p, c }: { p: PathMap; c: CertificateState }) {
  const passed = p.levels.filter((l) => l.passed).length, all = p.levels.length;
  return (
    <section aria-labelledby="certificate" className="mt-14 scroll-mt-6 lg:mt-20 print:hidden">
      <h2 id="certificate" className="mb-5 text-2xl sm:text-3xl">{c.mine ? "Your certificate" : "The certificate"}</h2>
      <Panel className="grid grid-cols-[minmax(0,1fr)] overflow-hidden lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="flex flex-col justify-center bg-sunken p-4 sm:p-8"><CertificatePreview key={String(c.earned)} course={p.id} name={p.name} locked={!c.earned} /></div>
        <div className="flex flex-col justify-center p-5 sm:p-8">
          {c.revoked ? <><h3 className="text-xl">This certificate was withdrawn</h3><p className="mt-2 text-muted">It can’t be downloaded any more. Ask the institute’s office about it.</p></>
          : c.earned ? <>
            <h3 className="flex items-center gap-2.5 text-xl sm:text-2xl"><Trophy filled aria-hidden className="size-7 shrink-0 text-gold-mark" />It’s yours. Well done!</h3>
            {c.writable ? <>
              <p className="mt-3">Made out to <strong className="font-semibold break-words">{c.name}</strong>.</p>
              <p className="mt-1 text-muted">{c.number ? "Is the name wrong? The institute’s office can put it right." : <>Is the name wrong? Change it in <Link href="/settings" className="font-medium text-brand-strong underline underline-offset-4">Settings</Link> first. After the download only the office can.</>}</p>
              <DownloadCertificate course={p.id} name={p.name} />
              <p className="mt-3 text-sm text-muted">A PDF on one A4 page, ready to print.</p>
              {c.check && <p className="mt-5 border-t border-line pt-5 text-muted">Number <span className="num font-medium text-ink">{c.number}</span>. Anyone can <Link href={new URL(c.check).pathname + new URL(c.check).search} className="font-medium text-brand-strong underline underline-offset-4">check it here</Link>.</p>}
            </> : <><p className="mt-3 text-muted">Your name has letters that the certificate can’t show. Write it in English letters, then come back.</p><LinkButton href="/settings" className="mt-5 self-start">Open Settings</LinkButton></>}
          </> : <>
            <h3 className="text-xl sm:text-2xl">{c.mine ? "Finish the course to get it" : "Your students get this at the end"}</h3>
            <p className="mt-2 text-muted">{c.mine ? "Pass the test of each level. Then you can download the real one, with your name on it." : "It opens for download once a student has passed the test of each level. It gets a number that anyone can check."}</p>
            {c.mine && <><p className="num mt-5 mb-2 font-medium">{passed} of {all} level tests passed</p><div className="overflow-hidden rounded-full"><Meter value={(passed / all) * 100} label={`${passed} of ${all} level tests passed`} /></div></>}
            {c.mine && <ul className="mt-4 space-y-2.5">{p.levels.map((l, i) => <li key={l.name} className="flex items-center gap-3">{l.passed ? <Check filled aria-label="Passed" className="size-6 shrink-0 text-brand" /> : <Lock aria-label="Still to pass" className="size-6 shrink-0 p-0.5 text-muted" />}<span className={l.passed ? "" : "text-muted"}>Level {i + 1}, {l.name}</span></li>)}</ul>}
            {c.mine && p.next && <LinkButton variant="secondary" href={`/course/${p.id}/${p.next.key}`} className="mt-6 max-w-full self-start max-sm:w-full"><span className="truncate">{p.got ? "Go on" : "Begin"}: {p.next.title}</span><ArrowRight aria-hidden /></LinkButton>}
          </>}
        </div>
      </Panel>
    </section>
  );
}
