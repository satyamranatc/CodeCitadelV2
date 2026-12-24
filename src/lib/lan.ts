import { networkInterfaces } from "node:os";

/** This computer's addresses on the home or office network, Wi-Fi first. Only for trying the site on a phone while developing. */
export const lanAddresses = () => Object.entries(networkInterfaces()).filter(([name]) => /^(en|eth|wl|Wi-?Fi|Ethernet)/i.test(name)).sort(([a], [b]) => a.localeCompare(b)).flatMap(([, list]) => (list ?? []).filter((n) => n.family === "IPv4" && !n.internal && !n.address.startsWith("169.254.")).map((n) => n.address));
