import { Auth0Client } from "@auth0/nextjs-auth0/server";

export const auth0Configured = Boolean(
  process.env.AUTH0_DOMAIN && process.env.AUTH0_CLIENT_ID &&
  process.env.AUTH0_CLIENT_SECRET && process.env.AUTH0_SECRET,
);

/** People stay signed in for 15 days after signing in, then sign in again. */
const SIGNED_IN = 15 * 24 * 60 * 60;

export const auth0 = auth0Configured
  ? new Auth0Client({ signInReturnToPath: "/dashboard", session: { absoluteDuration: SIGNED_IN, inactivityDuration: SIGNED_IN } })
  : null;
