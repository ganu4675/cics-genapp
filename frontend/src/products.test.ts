import { expect, it } from "vitest";
import { products, modes, recordPath } from "./products";
it("exposes only supported actions", () => {
  expect(modes("Commercial")).toEqual(["Inquire", "Add", "Delete", "Search"]);
  expect(modes("Customers")).not.toContain("Delete");
  expect(modes("House")).toContain("Update");
});
it("keeps both keys on inquiry and omits generated keys on add", () => {
  expect(recordPath(products.Motor, "2", "1")).toBe("/policies/M/2/1");
  expect(recordPath(products.Motor, "2", "1", true)).toBe("/policies/M/2");
  expect(recordPath(products.Customers, "1", "", true)).toBe("/customers");
});
