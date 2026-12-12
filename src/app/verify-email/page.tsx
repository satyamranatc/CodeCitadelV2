import { Gate } from "@/components/gate";
import { buttonClass } from "@/components/ui";
export default function VerifyEmail() {
  return <Gate title="Confirm your email first"><p className="mt-3 text-muted">We sent a confirmation link to your inbox when you signed up. Open it, then sign in again. This stops anyone else from using your address.</p><a href="/auth/logout" className={buttonClass("primary", "md", "mt-8 self-start")}>Sign in again</a></Gate>;
}
