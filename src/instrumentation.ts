import type { Instrumentation } from "next";

/** Every page, route or action that breaks passes here, so The Architect can find it by the reference on the error page. */
export const onRequestError: Instrumentation.onRequestError = async (err, _request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { fault } = await import("./lib/log"), digest = typeof err === "object" && err !== null && "digest" in err ? String(err.digest) : undefined;
  await fault(context.routePath, err, digest);
};
