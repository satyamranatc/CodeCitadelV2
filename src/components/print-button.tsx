"use client";
import { Printer } from "./icons";
import { Button } from "./ui";
export const PrintButton = () => <Button variant="secondary" className="print:hidden" onClick={() => window.print()}><Printer aria-hidden />Print or save PDF</Button>;
