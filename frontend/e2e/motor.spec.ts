import {
  test,
  expect,
  open,
  field,
  inquire,
  check,
  submitPolicy,
  addPolicy,
  edit,
  remove,
  alert,
} from "./journeys";
test("A06 read motor details", async ({ page }) => {
  await open(page, "Motor");
  await inquire(page, "2", "1");
  await check(page, {
    Make: "FORD",
    Model: "KA",
    Registration: "LL60LOO",
    Premium: "450",
  });
});
test("A07 reject wrong owner", async ({ page }) => {
  await open(page, "Motor");
  await inquire(page, "1", "1", true);
});
test("A08 reject missing parent", async ({ page }) => {
  await submitPolicy(page, "Motor", "999999");
  await alert(page, "70");
  await expect(field(page, "Policy number")).toHaveValue("");
});
test("A09 create and delete motor", async ({ page }) => {
  const id = await addPolicy(page, "Motor");
  await inquire(page, "2", id);
  await check(page, { Registration: "LL60LOO" });
  await remove(page, id);
});
test("A10 update premium and advance version", async ({ page }) => {
  const id = await addPolicy(page, "Motor");
  const before = await field(page, "Last changed").inputValue();
  await edit(page, "Premium", "520");
  await inquire(page, "2", id);
  await check(page, { Premium: "520" });
  await expect(field(page, "Last changed")).not.toHaveValue(before);
});
test("A11 reject stale update", async ({ page, context }) => {
  const id = await addPolicy(page, "Motor");
  const second = await context.newPage();
  await open(second, "Motor");
  await inquire(second, "2", id);
  await inquire(page, "2", id);
  await edit(page, "Premium", "520");
  await edit(second, "Premium", "530", true);
  await inquire(page, "2", id);
  await check(page, { Premium: "520" });
});
