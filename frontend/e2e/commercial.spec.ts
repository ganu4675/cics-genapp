import {
  test,
  expect,
  open,
  inquire,
  check,
  addPolicy,
  remove,
  search,
  alert,
  click,
} from "./journeys";
test("A16 commercial inquiry has no update", async ({ page }) => {
  await open(page, "Commercial");
  await inquire(page, "5", "9");
  await check(page, {
    Address: "TURF MOOR",
    Zipcode: "BB104BX",
    "Property type": "STADIUM",
  });
  await expect(page.getByRole("button", { name: /update|edit/i })).toHaveCount(
    0,
  );
});
test("A17 find Hursley Park three ways", async ({ page }) => {
  await open(page, "Commercial");
  for (const [key, value] of [
    ["Policy number", "10"],
    ["Customer number", "1"],
    ["Postcode", "SO212JN"],
  ]) {
    await search(page, key, value);
    const row = page
      .getByRole("row")
      .filter({ has: page.getByRole("button", { name: "10", exact: true }) });
    await expect(row).toContainText("HURSLEY PARK");
  }
});
test("A18 unmatched postcode", async ({ page }) => {
  await open(page, "Commercial");
  await search(page, "Postcode", "ZZ00ZZ");
  await alert(page, "01");
  await expect(page.locator(".details tbody tr")).toHaveCount(0);
});
test("A19 create, find and delete commercial", async ({ page }) => {
  const id = await addPolicy(page, "Commercial");
  await search(page, "Policy number", id);
  await click(page, id);
  await check(page, { Address: "TURF MOOR" });
  await remove(page, id);
});
test("A20 conflicting seed type", async ({ page }) => {
  await open(page, "House");
  await inquire(page, "6", "7", true);
  await page.getByRole("link", { name: "Home", exact: true }).click();
  await page
    .getByRole("link", { name: /Modernization source contract/ })
    .click();
  await expect(
    page.getByText(/Policy 7 has a commercial header .*house detail/),
  ).toBeVisible();
});
