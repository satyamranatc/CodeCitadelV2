import { expect, test } from "vitest";
import { keptCertificate } from "@/lib/kept-certificates";

test("links already given to a student keep working", () => {
  expect(keptCertificate("TPS-FS-2025-00010")).toMatchObject({ studentName: "Shanu Thakur", courseName: "Mern Stack with Project Work", duration: "01/12/2023 to 10/11/2024", status: "valid" });
  expect(keptCertificate("TPS-DS-2025-00011")).toMatchObject({ studentName: "Shanu Thakur", courseName: "DSA with Project Work", duration: "11/11/2024 to 10/03/2025", status: "valid" });
  for (const n of ["305023042023Q", "E20261057406", "305001122023M", "305011112024D"]) expect(keptCertificate(n)?.certificateId).toBe(n);
  for (const n of ["", "constructor", "TPS-FS-2025-00012"]) expect(keptCertificate(n)).toBeNull();
});
