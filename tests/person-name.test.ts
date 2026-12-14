import { expect, test } from "vitest";
import { nameProblem, properName, tidyName } from "@/lib/person-name";

test("a student's name has to be a real first and last name in English letters", () => {
  for (const ok of ["Asha Verma", "ROHAN MEHTA", "meera kapoor", "Dev Kumar Rao", "KABIR NAIR", "  Al  Noor Khan ", "Li Wu", "Rahul K Singh"]) expect(nameProblem(ok), ok).toBeNull();
  for (const bad of ["", "Meera", "asha@example.com", "asha verma@example.com", "Asha Verma2", "⭐ cool coder ⭐", "Asha 🙂", "Asha_Verma", "A. Verma", "Asha V", "आशा वर्मा", "Аsha Verma", "aaa bbb", "Test Student", "Asha Asha", "Mr Verma", "bcd fgh", "𝓐𝓼𝓱𝓪 Verma", "Asha <b>Verma</b>", "a".repeat(40) + " b", "one two three four five six"]) expect(nameProblem(bad), bad).not.toBeNull();
});
test("capitals are put right, and a name with its own capitals is left alone", () => {
  expect(properName("ROHAN  MEHTA")).toBe("Rohan Mehta"); expect(properName("isha bose")).toBe("Isha Bose"); expect(properName("Maria DeSouza")).toBe("Maria DeSouza"); expect(properName("pOOJA Das")).toBe("Pooja Das");
});
test("a name nobody checked loses its email, emoji, numbers and capitals", () => {
  expect(tidyName("ashaverma000@example.com")).toBe("Ashaverma"); expect(tidyName("meera.kapoor_9@example.com")).toBe("Meera Kapoor");
  expect(tidyName("⭐  cool  coder  ⭐")).toBe("Cool Coder"); expect(tidyName("KABIR NAIR")).toBe("Kabir Nair"); expect(tidyName("𝓡𝓲𝔂𝓪 José")).toBe("Riya Jose"); expect(tidyName("D'Souza")).toBe("Dsouza");
  expect(tidyName("Ášhà Vørmå")).toBe("Asha Vorma"); expect(tidyName("Mr._Verma__ 07")).toBe("Verma");
  for (const none of ["", "🙂", "12345@example.com", "आशा"]) expect(tidyName(none)).toBe("New Student");
  expect(nameProblem("New Student")).not.toBeNull();
});
