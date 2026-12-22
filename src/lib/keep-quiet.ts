/**
 * Auth0 writes its session cookie again on every visit. On a server action Next reads a new cookie as "someone else signed in":
 * it throws away every page it had ready and draws the open one again, so each autosave became a dozen requests.
 * Ordinary visits still renew the session.
 */
export function keepQuiet(res: Pick<Response, "headers">) { res.headers.delete("set-cookie"); res.headers.delete("x-middleware-set-cookie"); }
