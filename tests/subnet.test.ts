import { describe, expect, it } from "vitest";
import { loadTime, subnet, toIp, toNumber } from "@/lib/subnet";

describe("subnet", () => {
  it("reads only real addresses", () => { expect(toIp(toNumber("192.168.10.100")!)).toBe("192.168.10.100"); for (const bad of ["192.168.1.300", "10.0.0", "a.b.c.d", ""]) expect(toNumber(bad), bad).toBeNull(); });
  it("gives what the chapter works out by hand", () => {
    expect(subnet("192.168.10.100", 26)).toMatchObject({ mask: "255.255.255.192", network: "192.168.10.64", broadcast: "192.168.10.127", from: "192.168.10.65", to: "192.168.10.126", hosts: 62 });
    expect(subnet("10.0.1.40", 28)).toMatchObject({ network: "10.0.1.32" });
    expect(subnet("10.0.1.14", 24)).toMatchObject({ hosts: 254 }); expect(subnet("10.0.1.14", 25)).toMatchObject({ hosts: 126 }); expect(subnet("10.0.1.14", 27)).toMatchObject({ hosts: 30 });
  });
  it("counts the waiting for every file, and the carrying once", () => { expect(loadTime(60, 20, 100, 50)).toBeCloseTo(6.192, 3); });
});
