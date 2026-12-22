import { NextResponse, type NextRequest } from "next/server";
import { verifyOAuthState } from "@/lib/google-meet";
import { requireUser } from "@/lib/session";
import { saveGoogleAuthForUser } from "@/server/google-meet";

/** GET /api/integrations/google/callback — Completes Google OAuth 2.0 for a teacher/admin and stores encrypted tokens server-side. */
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const code = searchParams.get("code") ?? "";
  const stateRaw = searchParams.get("state") ?? "";
  const oauthError = searchParams.get("error") ?? "";

  const state = verifyOAuthState(stateRaw);
  const baseRedirect = state ? `/classes/${state.classId}/settings` : "/classes";
  const dest = (qs: string) => new URL(`${baseRedirect}${qs}#live-meeting`, req.url);

  if (oauthError) {
    return NextResponse.redirect(dest(`?meetError=${encodeURIComponent(oauthError)}`));
  }
  if (!state || !code) {
    return NextResponse.redirect(dest("?meetError=invalid_oauth_state"));
  }

  try {
    const user = await requireUser("teacher", "admin");
    if (user.id !== state.userId) {
      return NextResponse.redirect(dest("?meetError=account_mismatch"));
    }
    await saveGoogleAuthForUser(user.id, code, req.nextUrl.origin);
    return NextResponse.redirect(dest("?meetConnected=1"));
  } catch (err) {
    console.error("[google-meet callback]", err);
    return NextResponse.redirect(dest("?meetError=token_exchange_failed"));
  }
}
