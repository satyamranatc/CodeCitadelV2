/** An id for something still being written. The server takes an id only once, so a second press after a lost answer can't send it twice. */
export const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
