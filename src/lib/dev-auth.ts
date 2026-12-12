/**
 * Local sign-in without Auth0, so the app can be tried against a seeded database.
 * It needs an explicit flag AND a non-production build: `next build` fixes NODE_ENV to
 * "production", which makes this constant false in anything that can be deployed.
 */
export const devAuthEnabled =
  process.env.NODE_ENV !== "production" && process.env.DEV_AUTH === "1";
export const DEV_COOKIE = "cc_dev_user";
