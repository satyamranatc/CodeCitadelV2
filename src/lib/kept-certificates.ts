import type { CertificateDoc } from "./types";

/**
 * Certificates checked through this site while theprimestep.com's own checker was down. Their links are
 * already in use, so they must keep working until the verify page is retired. Copied as they were from the
 * first CodeCitadel (frontend/src/data/primeStepCertificates.js). Its other 150 rows were made-up
 * names from a generator, so they are left out on purpose.
 */
type Kept = Pick<CertificateDoc, "certificateId" | "studentName" | "courseName" | "duration" | "grade" | "instituteName" | "status"> & { issueDate: Date };
const shanu = { studentName: "Shanu Thakur", issueDate: new Date("2025-04-25T00:00:00.000Z"), grade: "Excellent", instituteName: "The Prime Step", status: "valid" } as const;
const mern = { ...shanu, courseName: "Mern Stack with Project Work", duration: "01/12/2023 to 10/11/2024" };
const dsa = { ...shanu, courseName: "DSA with Project Work", duration: "11/11/2024 to 10/03/2025" };
const both = { ...shanu, courseName: "Mern Stack with Project Work & DSA with Project Work", duration: "01/12/2023 to 10/03/2025" };

const KEPT: Record<string, Omit<Kept, "certificateId">> = {
  "TPS-FS-2025-00010": mern, "305001122023M": mern,
  "TPS-DS-2025-00011": dsa, "305011112024D": dsa,
  "305023042023Q": both, "E20261057406": both,
};
export const keptCertificate = (number: string): Kept | null => (Object.hasOwn(KEPT, number) ? { certificateId: number, ...KEPT[number]! } : null);
