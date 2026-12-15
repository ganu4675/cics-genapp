import {
  test,
  open,
  inquire,
  check,
  addPolicy,
  edit,
  remove,
} from "./journeys";
test("A12 read endowment", async ({ page }) => {
  await open(page, "Endowment");
  await inquire(page, "8", "4");
  await check(page, {
    "Fund name": "LIONTMR",
    Term: "5",
    "Sum assured": "12500",
    "Life assured": "J. MORRIS",
  });
});
test("A13 change endowment term and delete", async ({ page }) => {
  const id = await addPolicy(page, "Endowment");
  await edit(page, "Term", "9");
  await inquire(page, "2", id);
  await check(page, { Term: "9" });
  await remove(page, id);
});
test("A14 read house", async ({ page }) => {
  await open(page, "House");
  await inquire(page, "4", "6");
  await check(page, {
    "Property type": "HOUSE",
    Bedrooms: "5",
    Value: "1500000",
    Postcode: "SO211UP",
  });
});
test("A15 normalize updated postcode and delete", async ({ page }) => {
  const id = await addPolicy(page, "House");
  await edit(page, "Postcode", "sw11aa");
  await inquire(page, "2", id);
  await check(page, { Postcode: "SW11AA" });
  await remove(page, id);
});
