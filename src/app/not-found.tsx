import { Gate } from "@/components/gate";
import { LinkButton } from "@/components/ui";
export default function NotFound() {
  return <Gate title="This page isn't here"><p className="mt-3 text-muted">It may have been removed, or you may not have access to it.</p><div className="mt-8 flex flex-wrap gap-3"><LinkButton href="/dashboard">Go to your home page</LinkButton><LinkButton href="/notes" variant="secondary">Read the notes</LinkButton></div></Gate>;
}
