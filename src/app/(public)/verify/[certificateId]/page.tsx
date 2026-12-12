import { redirect } from "next/navigation";
/** QR codes already printed on certificates point to /verify/<number>. */
export const metadata = { robots: { index: false, follow: true } };

export default async function Page({ params }: PageProps<"/verify/[certificateId]">) {
  redirect(`/verify?id=${encodeURIComponent(decodeURIComponent((await params).certificateId))}`);
}
