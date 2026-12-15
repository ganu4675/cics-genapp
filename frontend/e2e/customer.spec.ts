import {
  test,
  expect,
  open,
  field,
  inquire,
  check,
  addCustomer,
  generated,
  edit,
  alert,
} from "./journeys";
test("A01 padded customer key", async ({ page }) => {
  await open(page, "Customers");
  await inquire(page, "0000000001");
  await check(page, {
    "First name": "Andrew",
    "Last name": "Pandy",
    "Date of birth": "1950-07-11",
    Postcode: "PI101OO",
  });
});
test("A02 missing customer clears previous details", async ({ page }) => {
  await open(page, "Customers");
  await inquire(page, "999999", undefined, true);
  await expect(field(page, "First name")).toHaveValue("");
});
test("A03 allocate customer and normalize postcode", async ({ page }) => {
  await addCustomer(page);
  await inquire(page, await generated(page, "customer"));
  await check(page, {
    "First name": "Ada",
    "Last name": "Lane",
    Postcode: "AB12CD",
  });
});
test("A04 persist mobile update", async ({ page }) => {
  await addCustomer(page);
  const id = await generated(page, "customer");
  await edit(page, "Phone mobile", "07700123456");
  await inquire(page, id);
  await check(page, { "Phone mobile": "07700123456" });
});
test("A05 reject long first name", async ({ page }) => {
  await addCustomer(page, "ABCDEFGHIJK");
  await alert(page, "98");
});
