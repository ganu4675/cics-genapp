export type Values = Record<string, string>;
export type Screen =
  | "Customers"
  | "Motor"
  | "Endowment"
  | "House"
  | "Commercial";
export type Mode = "Inquire" | "Add" | "Update" | "Delete" | "Search";
export type Product = {
  code: string;
  keys: [string, string];
  color: string;
  intro: string;
  summary: string;
  note: string;
  fields: Values;
  sample: Values;
  guidance: string;
};

const dates = { issueDate: "Issue date", expiryDate: "Expiry date" };
export const products: Record<Screen, Product> = {
  Customers: {
    code: "",
    keys: ["1", ""],
    color: "#1769aa",
    intro:
      "SSC1 customer inquire, add and update with legacy return-code handling.",
    summary: "Inquire, add and update customer records (SSC1).",
    note: "RC 01 not found • RC 98 validation",
    fields: {
      firstName: "First name",
      lastName: "Last name",
      dateOfBirth: "Date of birth",
      houseName: "House name",
      houseNumber: "House number",
      postcode: "Postcode",
      phonehome: "Phone home",
      phonemobile: "Phone mobile",
      emailaddress: "Email",
    },
    sample: {},
    guidance: "Postcodes are normalized to uppercase.",
  },
  Motor: {
    code: "M",
    keys: ["2", "1"],
    color: "#1769aa",
    intro: "SSP1 motor policy inquire, add, optimistic update and delete.",
    summary: "Inquire, add, update and delete motor cover (SSP1).",
    note: "Optimistic timestamp conflict RC 02",
    fields: {
      make: "Make",
      model: "Model",
      value: "Value",
      regNumber: "Registration",
      colour: "Colour",
      cc: "CC",
      yearOfManufacture: "Manufactured",
      premium: "Premium",
      accidents: "Accidents",
      ...dates,
      lastChanged: "Last changed",
    },
    sample: {
      Make: "FORD",
      Model: "KA",
      Registration: "LL60LOO",
      Premium: "450",
    },
    guidance:
      "Saving updates the timestamp. If another user has changed the policy, you’ll see RC 02. Inquire again before retrying.",
  },
  Endowment: {
    code: "E",
    keys: ["8", "4"],
    color: "#7c3aed",
    intro:
      "SSP2 endowment policy with fund, term, sum assured and life-assured details.",
    summary: "With-profits, equities and managed funds (SSP2).",
    note: "Y/N flags, fund, term and sum assured",
    fields: {
      withProfits: "With profits",
      equities: "Equities",
      managedFund: "Managed fund",
      fundName: "Fund name",
      term: "Term",
      sumAssured: "Sum assured",
      lifeAssured: "Life assured",
      ...dates,
    },
    sample: {
      Fund: "LIONTMR",
      Term: "5",
      "Sum assured": "12500",
      "Life assured": "J. MORRIS",
    },
    guidance:
      "Enter Y or N for each investment option. If the policy has changed since inquiry, refresh the record before saving.",
  },
  House: {
    code: "H",
    keys: ["4", "6"],
    color: "#b54708",
    intro: "SSP3 house policy inquire, add, optimistic update and delete.",
    summary: "Property cover for houses, flats and farms (SSP3).",
    note: "Bedrooms, value and postcode",
    fields: {
      propertyType: "Property type",
      bedrooms: "Bedrooms",
      value: "Value",
      houseName: "House name",
      houseNumber: "House number",
      postcode: "Postcode",
      ...dates,
    },
    sample: {
      Property: "HOUSE",
      Bedrooms: "5",
      Value: "1500000",
      Postcode: "SO211UP",
    },
    guidance:
      "House postcodes are normalized to uppercase. Validation checks fixed-length copybook limits before saving.",
  },
  Commercial: {
    code: "C",
    keys: ["5", "9"],
    color: "#b42318",
    intro: "SSP4 commercial inquire, search, add and delete.",
    summary: "Search, add and delete commercial cover (SSP4).",
    note: "No update in the base application",
    fields: {
      address: "Address",
      zipcode: "Zipcode",
      latitudeN: "Latitude",
      longitudeW: "Longitude",
      customer: "Customer",
      propertyType: "Property type",
      firePeril: "Fire peril",
      firePremium: "Fire premium",
      crimePeril: "Crime peril",
      crimePremium: "Crime premium",
      floodPeril: "Flood peril",
      floodPremium: "Flood premium",
      weatherPeril: "Weather peril",
      weatherPremium: "Weather premium",
      status: "Status",
      rejectionReason: "Rejection reason",
      ...dates,
    },
    sample: {
      Address: "TURF MOOR",
      Zipcode: "BB104BX",
      Property: "STADIUM",
      Status: "ACTIVE",
    },
    guidance:
      "Inquire with both keys, or search by policy number, customer number or postcode. SSP4 supports adding and deleting commercial cover.",
  },
};
export const screens = Object.keys(products) as Screen[];
export function modes(screen: Screen): Mode[] {
  if (screen === "Customers") return ["Inquire", "Add", "Update"];
  if (screen === "Commercial") return ["Inquire", "Add", "Delete", "Search"];
  return ["Inquire", "Add", "Update", "Delete"];
}
export function title(screen: Screen) {
  return screen === "Customers" ? screen : screen + " Policies";
}
export function recordPath(
  product: Product,
  owner: string,
  policy: string,
  adding = false,
) {
  const id = encodeURIComponent(owner.trim());
  if (!product.code) return adding ? "/customers" : "/customers/" + id;
  const base = "/policies/" + product.code + "/" + id;
  return adding ? base : base + "/" + encodeURIComponent(policy.trim());
}
export async function request<T>(
  path: string,
  method = "GET",
  values?: Values,
): Promise<T> {
  const response = await fetch("/api" + path, {
    method,
    headers: values ? { "Content-Type": "application/json" } : {},
    body: values ? JSON.stringify(values) : undefined,
  });
  if (!response.headers.get("content-type")?.includes("application/json"))
    throw Error("The insurance service is unavailable.");
  const result = await response.json();
  if (!response.ok)
    throw Error("[RC " + result.returnCode + "] " + result.message);
  return result.data;
}
