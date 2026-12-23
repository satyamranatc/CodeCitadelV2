"use client";
import { useRouter } from "next/navigation";
import { joinClass } from "@/server/actions/classes";
import { CopyButton, Modal, useAction } from "./client";
import { Button } from "./ui";

/** For the class teacher: the link to send, and a QR code to put on the big screen. */
export function InviteLink({ url, qr, code, name }: { url: string; qr: string; code: string; name: string }) {
  return (
    <div className="flex flex-wrap gap-2"><CopyButton text={url} label="Copy invite link" />
      <Modal title={`Join ${name}`} trigger={<Button variant="secondary" size="sm">Show QR code</Button>}>
        <div className="text-center">
          {/* Always black on white, also in dark mode: many cameras can't read it the other way round. */}
          <div role="img" aria-label={`QR code to join ${name}`} className="mx-auto aspect-square w-full max-w-[min(24rem,52dvh)] overflow-hidden rounded-2xl border border-line bg-white p-2 [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} />
          <p className="mt-4 text-lg font-medium">Point your phone’s camera at the code</p>
          <p className="mt-1 text-muted">Or type the class code <strong className="font-semibold tracking-[0.12em] text-ink">{code}</strong></p>
          <div className="mt-5 flex justify-center"><CopyButton text={url} label="Copy invite link" /></div>
        </div>
      </Modal>
    </div>
  );
}

export function JoinInvite({ code }: { code: string }) {
  const { pending, run } = useAction(), router = useRouter();
  return <Button disabled={pending} onClick={() => run(() => joinClass({ code }), (d) => { if (d) router.replace(`/classes/${d.id}`); })}>{pending ? "Joining…" : "Join class"}</Button>;
}
