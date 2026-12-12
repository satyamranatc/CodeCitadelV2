import { Gate } from "@/components/gate";
import { LinkButton } from "@/components/ui";
export default function NotFound() {
  return <Gate title="This page isn't here"><p className="mt-3 text-muted">It may have been removed, or you may not have access to it.</p><LinkButton href="/dashboard" className="mt-8 self-start">Go to your home page</LinkButton></Gate>;
}
