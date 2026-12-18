/** An API address that doesn't exist answers in JSON like the rest, and not with a whole web page. */
const missing = () => Response.json({ message: "There is nothing at this address." }, { status: 404, headers: { "Cache-Control": "no-store" } });
export { missing as DELETE, missing as GET, missing as PATCH, missing as POST, missing as PUT };
