// Fixtures and expectations are frozen in docs/analysis-v1.md, A01–A20.
import { expect, type Page } from "@playwright/test";
export { test, expect } from "@playwright/test";

type Product = "Motor" | "Endowment" | "House" | "Commercial";
const fixtures: Record<Product, Record<string, string>> = {
  Motor: {
    Make: "FORD",
    Model: "KA",
    Value: "8500",
    Registration: "LL60LOO",
    Colour: "ORANGE",
    CC: "1000",
    Manufactured: "1999-07-19",
    Premium: "450",
    Accidents: "0",
  },
  Endowment: {
    "With profits": "Y",
    Equities: "Y",
    "Managed fund": "N",
    "Fund name": "LIONTMR",
    Term: "5",
    "Sum assured": "12500",
    "Life assured": "J. MORRIS",
  },
  House: {
    "Property type": "HOUSE",
    Bedrooms: "5",
    Value: "1500000",
    "House number": "5",
    Postcode: "SO211UP",
  },
  Commercial: {
    Address: "TURF MOOR",
    Zipcode: "BB104BX",
    Latitude: "53.78847",
    Longitude: "-2.230325",
    Customer: "Burnley Football Club",
    "Property type": "STADIUM",
    "Fire peril": "1",
    "Fire premium": "44000",
    "Crime peril": "2",
    "Crime premium": "25000",
    "Flood peril": "3",
    "Flood premium": "15000",
    "Weather peril": "4",
    "Weather premium": "6000",
    Status: "1",
    "Rejection reason": "ACTIVE",
  },
};

export const field = (page: Page, name: string) =>
  page.getByLabel(name, { exact: true });
export const click = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();
export const result = (page: Page) => page.getByRole("status");
export const alert = (page: Page, code: string) =>
  expect(page.getByRole("alert")).toContainText("[RC " + code + "]");

export async function open(page: Page, screen: Product | "Customers") {
  await page.goto("/");
  await page.getByRole("navigation").getByText(screen, { exact: true }).click();
  await expect(result(page)).toContainText("Found ");
}

async function fill(page: Page, values: Record<string, string>) {
  for (const [label, value] of Object.entries(values))
    await field(page, label).fill(value);
}

export async function check(page: Page, values: Record<string, string>) {
  for (const [label, value] of Object.entries(values))
    await expect(field(page, label)).toHaveValue(value);
}

export async function inquire(
  page: Page,
  owner: string,
  number?: string,
  missing = false,
) {
  await field(page, "Customer number").fill(owner);
  if (number) await field(page, "Policy number").fill(number);
  await page
    .locator("form")
    .getByRole("button", { name: "Inquire", exact: true })
    .click();
  if (missing) await alert(page, "01");
  else
    await expect(result(page)).toContainText(
      "Found " + (number ? "policy " : "customer ") + Number(number ?? owner),
    );
}

export async function addCustomer(page: Page, name = "Ada") {
  await open(page, "Customers");
  await click(page, "Add");
  await fill(page, {
    "First name": name,
    "Last name": "Lane",
    "Date of birth": "1980-03-14",
    Postcode: "ab12cd",
  });
  await click(page, "Add customer");
}

export async function generated(page: Page, noun: "customer" | "policy") {
  await expect(result(page)).toContainText("Added " + noun);
  const number = await field(
    page,
    noun === "customer" ? "Customer number" : "Policy number",
  ).inputValue();
  expect(Number(number)).toBeGreaterThanOrEqual(1000001);
  return number;
}

export async function submitPolicy(
  page: Page,
  product: Product,
  owner: string,
) {
  await open(page, product);
  await click(page, "Add");
  await fill(page, {
    "Customer number": owner,
    ...fixtures[product],
    "Issue date": "2026-01-01",
    "Expiry date": "2027-01-01",
  });
  await click(page, "Add policy");
}

export async function addPolicy(page: Page, product: Product) {
  await submitPolicy(page, product, "2");
  return generated(page, "policy");
}

export async function edit(
  page: Page,
  label: string,
  value: string,
  stale = false,
) {
  await click(page, "Update");
  await field(page, label).fill(value);
  await click(page, "Save update");
  if (stale) await alert(page, "02");
  else await expect(result(page)).toContainText("Updated ");
}

export async function remove(page: Page, number: string) {
  page.once("dialog", (dialog) => dialog.accept());
  await click(page, "Delete policy");
  await expect(result(page)).toContainText("Deleted policy " + number);
  await inquire(page, "2", number, true);
}

export async function search(page: Page, label: string, value: string) {
  await click(page, "Search");
  await page.getByRole("combobox").selectOption({ label });
  await field(page, "Search value").fill(value);
  await click(page, "Search policies");
}
