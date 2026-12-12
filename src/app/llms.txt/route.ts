import { AUTHOR, DESCRIPTION, PRIME_STEP, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export function GET() {
  const body = `# CodeCitadel

> ${DESCRIPTION}

CodeCitadel is built and maintained by ${AUTHOR.name} (${AUTHOR.alternateName}) for The Prime Step, Indore, Madhya Pradesh, India. Most of the app is behind sign-in; only the pages below are public.

## Public pages

- [Home](${SITE_URL}/): what CodeCitadel does for students and teachers, subjects taught, and FAQs
- [Verify a certificate](${SITE_URL}/verify): check any CodeCitadel certificate by its number, no account needed
- [Ask for a call](${SITE_URL}/callback): request a callback about courses

## Features

- Live class questions answerable from a phone
- Assignments, roadmaps and leaderboards
- Timed multiple-choice and coding exams with activity monitoring
- Certificates with a number and QR code

## Related

- [The Prime Step](${PRIME_STEP}): the institute behind CodeCitadel
- [${AUTHOR.name}](${AUTHOR.url}): who built and manages CodeCitadel
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
