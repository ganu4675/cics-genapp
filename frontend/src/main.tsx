import { useEffect, useState, type CSSProperties } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import { products, request, screens, title, type Screen } from "./products";
import { Transaction } from "./Transaction";
import "./style.css";

type Health = { status: string; inconsistentPolicies: string[] };

function Dashboard({ health }: { health: Health | null }) {
  return (
    <>
      <h1>GenApp dashboard</h1>
      <p>
        Insurance administration home with direct journeys into the five legacy
        menu areas.
      </p>
      <span
        className={"badge health " + (health?.status === "DOWN" ? "bad" : "")}
      >
        Backend {health?.status ?? "connecting"} — genapp-backend
      </span>
      <div className="cards">
        {screens.map((screen) => {
          const product = products[screen];
          return (
            <a
              key={screen}
              className="panel journey"
              href={"#" + screen}
              style={
                {
                  "--accent": screen === "Motor" ? "#0f766e" : product.color,
                } as CSSProperties
              }
            >
              <h2>{title(screen)}</h2>
              <p>{product.summary}</p>
              <span>{product.note}</span>
            </a>
          );
        })}
        <a className="panel contract" href="#Rules">
          <h2>Modernization source contract</h2>
          <strong>Derived from the authoritative technical analysis</strong>
          <ul>
            <li>31 COBOL programs, 13 copybooks, five 3270 menus</li>
            <li>Customer and policy data follow the Db2 schema</li>
            <li>Customer and policy numbers start at 1000001</li>
            <li>API responses preserve legacy return codes</li>
            <li>
              VSAM, named counters, TSQs and WSIM are mainframe infrastructure
            </li>
          </ul>
          <span className="badge">
            20 analysis-derived acceptance scenarios
          </span>
        </a>
      </div>
    </>
  );
}

const codes = [
  ["00", "Success", "2xx success"],
  ["01", "Not found", "404 + business error"],
  ["02", "Update conflict", "409 + stale timestamp"],
  ["70", "Customer missing", "422 + no partial write"],
  ["90", "Persistence error", "500 + structured log"],
  ["98", "Malformed or too long", "400 validation"],
  ["99", "Unsupported request", "400 unsupported"],
];
const steps = [
  ["Inquire policy", "Capture the exact lastChanged timestamp."],
  ["Save update", "Submit the same timestamp."],
  ["Success", "Receive a later timestamp."],
  ["Conflict", "A stale retry returns RC 02 and HTTP 409."],
];
function Rules({ health }: { health: Health | null }) {
  return (
    <>
      <h1>States &amp; business rules</h1>
      <p>
        Shared validation, error, concurrency, search and seed-integrity states.
      </p>
      <div className="rules">
        <section className="panel">
          <h2>Legacy return-code contract</h2>
          <table>
            <thead>
              <tr>
                <th>RC</th>
                <th>Meaning</th>
                <th>Modern response</th>
              </tr>
            </thead>
            <tbody>
              {codes.map((row) => (
                <tr key={row[0]}>
                  {row.map((value) => (
                    <td key={value}>{value}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="panel green">
          <h2>Optimistic concurrency journey</h2>
          <ol>
            {steps.map(([step, description], index) => (
              <li key={step}>
                <b>{index + 1}</b>
                <strong>{step}</strong>
                <p>{description}</p>
              </li>
            ))}
          </ol>
        </section>
        <section className="panel red">
          <h2>Search and empty states</h2>
          <p>
            Search commercial policies by policy number, customer number or
            postcode. An unmatched search shows “[RC 01] No matching commercial
            policies”.
          </p>
          <span className="badge bad">Empty search — RC 01</span>
        </section>
        <section className="panel amber">
          <h2>Seed-data integrity state</h2>
          <p>
            {health?.inconsistentPolicies?.includes("7")
              ? "Policy 7 has a commercial header (C) and a house detail row. It is excluded from typed results until reconciled."
              : "Checking policy 7 against the Db2 seed."}
          </p>
          <span className="badge">Identity allocation ≥ 1000001</span>
        </section>
      </div>
    </>
  );
}

function App() {
  const [route, setRoute] = useState(location.hash.slice(1));
  const [health, setHealth] = useState<Health | null>(null);
  useEffect(() => {
    function navigate() {
      setRoute(location.hash.slice(1));
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  useEffect(() => {
    request<Health>("/health")
      .then(setHealth)
      .catch(() => setHealth({ status: "DOWN", inconsistentPolicies: [] }));
  }, [route]);
  const active = screens.find((name) => name === route);
  return (
    <>
      <header>
        <a className="brand" href="#Home">
          GENAPP<small>General Insurance Administration</small>
        </a>
        <nav>
          {["Home", ...screens].map((name) => (
            <a
              key={name}
              href={"#" + name}
              aria-current={(route || "Home") === name ? "page" : undefined}
            >
              {name}
            </a>
          ))}
        </nav>
      </header>
      <main>
        {active ? (
          <Transaction key={active} screen={active} />
        ) : route === "Rules" ? (
          <Rules health={health} />
        ) : (
          <Dashboard health={health} />
        )}
      </main>
    </>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
