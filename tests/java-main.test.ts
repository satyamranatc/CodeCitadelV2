import { describe, expect, it } from "vitest";
import { hasMain, javaMain } from "@/lib/java-main";

const inMain = (s: string) => s.slice(s.indexOf("void main("));

describe("a Java example becomes a whole Main.java", () => {
  it("puts plain lines inside main", () => expect(inMain(javaMain('System.out.println("hi");'))).toContain('System.out.println("hi");'));
  it("keeps types, with their annotations, out of main", () => {
    const s = javaMain('import java.lang.annotation.*;\n\n@Retention(RetentionPolicy.RUNTIME) @interface Note { String value(); }\n@Note("a") class A { }\nrecord B(int n) {}\n\nSystem.out.println(new B(1));');
    for (const t of ["@interface Note", "class A", "record B"]) expect(s.split(t).length, t).toBe(2);
    expect(inMain(s)).toContain("new B(1)");
    expect(s.indexOf("import java.lang.annotation.*;")).toBeLessThan(s.indexOf("class Main"));
  });
  it("makes static methods part of Main", () => { const s = javaMain("static int two() { return 2; }\nSystem.out.println(two());"); expect(s.indexOf("class Main")).toBeLessThan(s.indexOf("static int two()")); expect(s.split("static int two()").length).toBe(2); });
  it("leaves a finished program alone", () => { const s = "class Main { public static void main(String[] a) { } }"; expect(hasMain(s)).toBe(true); expect(javaMain(s)).toBe(s); });
});
