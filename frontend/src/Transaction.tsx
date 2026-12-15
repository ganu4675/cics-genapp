import { useEffect, useState, type CSSProperties } from "react";
import {
  products,
  recordPath,
  modes,
  request,
  title,
  type Mode,
  type Screen,
  type Product,
  type Values,
} from "./products";

function Reference({ product }: { product: Product }) {
  if (!product.code)
    return (
      <section className="panel red examples">
        <h2>Error states</h2>
        <strong>[RC 01] Customer 999999 not found</strong>
        <p>Check the customer number and inquire again.</p>
        <strong>[RC 98] firstName exceeds maximum length 10</strong>
        <p>Validation checks the COMMAREA length limits before saving.</p>
        <span className="badge">Postcode normalized to uppercase</span>
      </section>
    );
  return (
    <section className="panel sample">
      <h2>Expected seeded result</h2>
      <table>
        <thead>
          <tr>
            <th>Field</th>
            <th>Value</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(product.sample).map(([label, value]) => (
            <tr key={label}>
              <td>{label}</td>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Details({
  product,
  values,
  editable,
  change,
}: {
  product: Product;
  values: Values;
  editable: boolean;
  change: (v: Values) => void;
}) {
  return (
    <div className="fields">
      {Object.entries(product.fields).map(([key, label]) => {
        if (!editable && product.code === "C") {
          if (key.endsWith("Premium") || key.endsWith("Date")) return null;
          if (key.endsWith("Peril")) {
            const premium = key.replace("Peril", "Premium");
            return (
              <label key={key}>
                {label}/premium
                <input
                  readOnly
                  value={
                    values[key] ? values[key] + " / " + values[premium] : ""
                  }
                />
              </label>
            );
          }
        }
        const readOnly = !editable || key === "lastChanged";
        const date =
          key.endsWith("Date") ||
          ["yearOfManufacture", "dateOfBirth"].includes(key);
        return (
          <label key={key}>
            {label}
            <input
              readOnly={readOnly}
              placeholder={editable && date ? "YYYY-MM-DD" : undefined}
              value={
                readOnly && key === "status" && values[key] === "1"
                  ? "1 — Active"
                  : (values[key] ?? "")
              }
              onChange={(e) => change({ ...values, [key]: e.target.value })}
            />
          </label>
        );
      })}
    </div>
  );
}

export function Transaction({ screen }: { screen: Screen }) {
  const product = products[screen];
  const customer = screen === "Customers";
  const commercial = screen === "Commercial";
  const noun = customer ? "customer" : "policy";
  const [mode, setMode] = useState<Mode>("Inquire");
  const [owner, setOwner] = useState(product.keys[0]);
  const [number, setNumber] = useState(product.keys[1]);
  const [values, setValues] = useState<Values>({});
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [field, setField] = useState("policyNumber");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Values[]>([]);
  const adding = mode === "Add";
  const searching = mode === "Search";
  const loaded = !!values.customerNumber;
  const editable = adding || (mode === "Update" && loaded);

  function reset() {
    setValues({});
    setError("");
    setMessage("");
    setResults([]);
  }
  function select(next: Mode) {
    if (next === mode) return;
    setMode(next);
    setError("");
    setMessage("");
    if (
      next === "Add" ||
      next === "Search" ||
      adding ||
      searching ||
      mode === "Update"
    ) {
      reset();
      if (next === "Add") {
        setNumber("");
        if (customer) setOwner("");
      }
    }
  }
  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await work();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }
  function inquire() {
    reset();
    return run(async () => {
      if (!owner.trim() || (!customer && !number.trim()))
        throw Error("[RC 98] Enter the required keys");
      const record = await request<Values>(recordPath(product, owner, number));
      setValues(record);
      setMessage(
        "Found " +
          noun +
          " " +
          (customer ? record.customerNumber : record.policyNumber),
      );
    });
  }
  useEffect(() => {
    void inquire();
  }, []);
  function search() {
    reset();
    return run(async () => {
      const params = new URLSearchParams({ field, value: query });
      setResults(await request<Values[]>("/commercial?" + params));
    });
  }
  function save() {
    return run(async () => {
      if (!customer && !owner.trim())
        throw Error("[RC 98] Enter a customer number");
      const record = await request<Values>(
        recordPath(product, owner, number, adding),
        adding ? "POST" : "PUT",
        values,
      );
      setValues(record);
      setOwner(record.customerNumber);
      setNumber(record.policyNumber ?? "");
      setMessage(
        "Success: " +
          (adding ? "Added " : "Updated ") +
          noun +
          " " +
          (customer ? record.customerNumber : record.policyNumber),
      );
      setMode("Inquire");
    });
  }
  function remove() {
    if (
      !window.confirm(
        "Delete policy " + number + " for customer " + owner + "?",
      )
    )
      return;
    return run(async () => {
      await request(recordPath(product, owner, number), "DELETE");
      setValues({});
      setMessage("Deleted policy " + number);
      setMode("Inquire");
    });
  }

  return (
    <div style={{ "--accent": product.color } as CSSProperties}>
      <h1>{title(screen)}</h1>
      <p>{product.intro}</p>
      <div className="tabs">
        {modes(screen).map((action) => (
          <button
            key={action}
            disabled={busy}
            aria-pressed={action === mode}
            onClick={() => select(action)}
          >
            {action}
          </button>
        ))}
      </div>
      <div className="workspace">
        <aside>
          <form
            className="panel keys"
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy && !adding) void (searching ? search() : inquire());
            }}
          >
            <h2>{customer ? "Customer" : "Policy"} keys</h2>
            <fieldset disabled={busy}>
              {searching ? (
                <>
                  <label>
                    Search by
                    <select
                      value={field}
                      onChange={(e) => {
                        reset();
                        setField(e.target.value);
                      }}
                    >
                      <option value="policyNumber">Policy number</option>
                      <option value="customerNumber">Customer number</option>
                      <option value="zipcode">Postcode</option>
                    </select>
                  </label>
                  <label>
                    Search value
                    <input
                      value={query}
                      onChange={(e) => {
                        reset();
                        setQuery(e.target.value);
                      }}
                    />
                  </label>
                  <button>Search policies</button>
                </>
              ) : (
                <>
                  <label>
                    Customer number
                    <input
                      inputMode="numeric"
                      readOnly={adding && customer}
                      placeholder={adding && customer ? "Assigned on save" : ""}
                      value={owner}
                      onChange={(e) => {
                        if (!adding) reset();
                        setOwner(e.target.value);
                      }}
                    />
                  </label>
                  {!customer && (
                    <label>
                      Policy number
                      <input
                        inputMode="numeric"
                        readOnly={adding}
                        placeholder={adding ? "Assigned on save" : ""}
                        value={number}
                        onChange={(e) => {
                          reset();
                          setNumber(e.target.value);
                        }}
                      />
                    </label>
                  )}
                  {!adding && <button>Inquire</button>}
                </>
              )}
            </fieldset>
          </form>
          <Reference product={product} />
          {commercial && (
            <section className="panel help">
              <h2>Commercial search modes</h2>02ICOM policy number · 03ICOM
              customer number · 05ICOM postcode
            </section>
          )}
        </aside>
        <div className="right">
          <section className="panel details" aria-busy={busy}>
            {searching ? (
              <>
                <h2>Commercial search results</h2>
                {results.length > 0 && (
                  <div className="scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Policy</th>
                          <th>Customer</th>
                          <th>Address</th>
                          <th>Postcode</th>
                        </tr>
                      </thead>
                      <tbody>
                        {results.map((record) => (
                          <tr key={record.policyNumber}>
                            <td>
                              <button
                                onClick={() => {
                                  setOwner(record.customerNumber);
                                  setNumber(record.policyNumber);
                                  setValues(record);
                                  setMode("Inquire");
                                }}
                              >
                                {record.policyNumber}
                              </button>
                            </td>
                            <td>{record.customerNumber}</td>
                            <td>{record.address}</td>
                            <td>{record.zipcode}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            ) : (
              <>
                <h2>{customer ? "Customer" : screen + " policy"} details</h2>
                <fieldset disabled={busy}>
                  <Details
                    product={product}
                    values={values}
                    editable={editable}
                    change={setValues}
                  />
                  <div className="actions">
                    <button onClick={() => (adding ? save() : select("Add"))}>
                      Add {noun}
                    </button>
                    {!commercial && (
                      <button
                        className="outline"
                        disabled={!loaded || adding}
                        onClick={() =>
                          mode === "Update" ? save() : select("Update")
                        }
                      >
                        {mode === "Update" ? "Save update" : "Edit " + noun}
                      </button>
                    )}
                    {!customer && (
                      <button
                        className="danger"
                        disabled={!loaded || adding}
                        onClick={remove}
                      >
                        Delete policy
                      </button>
                    )}
                    {commercial && (
                      <small>SSP4 has no commercial update branch.</small>
                    )}
                  </div>
                </fieldset>
              </>
            )}
            {error ? (
              <div className="notice red" role="alert">
                {error}
              </div>
            ) : (
              <div
                role="status"
                className={customer ? "panel green result" : "status"}
              >
                {customer && <h2>Result state</h2>}
                {busy ? "Loading…" : message}
              </div>
            )}
          </section>
          {!customer && (
            <section className="panel help">
              <h2>Business states</h2>
              {product.guidance}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
