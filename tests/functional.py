"""Run the 50 cases in docs/functional-cases.md against a local test ledger."""
import json
import os
import unittest
from concurrent.futures import ThreadPoolExecutor
from urllib.error import HTTPError
from urllib.request import Request, urlopen

BASE = "http://127.0.0.1:" + os.getenv("PORT", "8181") + "/api"
ADA = dict(firstName="Ada", lastName="Lane", dateOfBirth="1980-03-14", postcode="ab12cd")
FIXTURES = {"M": "2/1", "E": "8/4", "H": "4/6", "C": "5/9"}
SEARCH = "/commercial?field="


def send(path, method="GET", body=None):
    data = body if isinstance(body, bytes) else json.dumps(body).encode() if body is not None else None
    request = Request(BASE + path, data, {"Content-Type": "application/json"}, method=method)
    try:
        response = urlopen(request, timeout=10)
    except HTTPError as error:
        response = error
    with response:
        return response.status, json.load(response)


class Functional(unittest.TestCase):
    def api(self, path, method="GET", body=None, status=None, code="00"):
        actual, result = send(path, method, body)
        self.assertEqual(actual, status or (201 if method == "POST" else 200), result)
        self.assertEqual(result["returnCode"], code)
        return result.get("data")

    def invalid(self, path, body):
        self.api(path, "POST", body, 400, "98")

    def seed(self, kind):
        return self.api(f"/policies/{kind}/{FIXTURES[kind]}")

    def add(self, kind, **changes):
        data = self.seed(kind) | changes
        base = f"/policies/{kind}/2"
        policy = self.api(base, "POST", data)
        self.assertGreaterEqual(int(policy["policyNumber"]), 1000001)
        return base + "/" + policy["policyNumber"]

    def delete(self, path):
        self.api(path, "DELETE")
        self.api(path, status=404, code="01")

    def test_01(self):
        self.assertEqual(self.api("/health")["status"], "UP")

    def test_02(self):
        row = self.api("/customers/0000000001")
        self.assertEqual((row["firstName"], row["lastName"]), ("Andrew", "Pandy"))

    def test_03(self):
        self.api("/customers/999999", status=404, code="01")

    def test_04(self):
        number = self.api("/customers", "POST", ADA)["customerNumber"]
        self.assertGreaterEqual(int(number), 1000001)
        self.assertEqual(self.api("/customers/" + number)["postcode"], "AB12CD")

    def test_05(self):
        path = "/customers/" + self.api("/customers", "POST", ADA)["customerNumber"]
        self.api(path, "PUT", dict(ADA, phonemobile="07700123456"))
        self.assertEqual(self.api(path)["phonemobile"], "07700123456")

    def test_06(self):
        self.api("/customers/999999", "PUT", ADA, 404, "01")

    def test_07(self):
        self.invalid("/customers", dict(ADA, firstName="x" * 11))

    def test_08(self):
        self.invalid("/customers", dict(ADA, lastName="x" * 21))

    def test_09(self):
        self.invalid("/customers", dict(ADA, dateOfBirth="2025-02-29"))

    def test_10(self):
        self.invalid("/customers", dict(ADA, houseNumber="12345"))

    def test_11(self):
        self.invalid("/customers", dict(ADA, emailaddress="x" * 101))

    def test_12(self):
        self.invalid("/customers", {})

    def test_13(self):
        self.api("/customers", "POST", dict(ADA, firstName="X" * 10, lastName="X" * 20))

    def test_14(self):
        self.invalid("/customers", dict(ADA, phonemobile="1" * 21))

    def test_15(self):
        row = self.seed("M")
        self.assertEqual([row[k] for k in ("make", "model", "premium")], ["FORD", "KA", "450"])

    def test_16(self):
        self.api("/policies/M/1/1", status=404, code="01")

    def test_17(self):
        self.api("/policies/E/2/1", status=404, code="01")

    def test_18(self):
        self.assertEqual(self.api(self.add("M"))["regNumber"], "LL60LOO")

    def test_19(self):
        path = self.add("M")
        old = self.api(path)
        self.api(path, "PUT", dict(old, premium="520"))
        saved = self.api(path)
        self.assertGreater(saved["lastChanged"], old["lastChanged"])
        self.assertEqual(saved["premium"], "520")

    def test_20(self):
        path = self.add("M")
        old = self.api(path)
        with ThreadPoolExecutor(2) as pool:
            results = list(pool.map(lambda p: send(path, "PUT", dict(old, premium=p)), ["520", "530"]))
        self.assertCountEqual([(s, r["returnCode"]) for s, r in results], [(200, "00"), (409, "02")])
        winner = next(r["data"] for s, r in results if s == 200)
        self.assertEqual(self.api(path), winner)

    def test_21(self):
        path = self.add("M")
        self.api(path, "DELETE")
        self.delete(path)

    def test_22(self):
        self.api("/policies/M/999999", "POST", self.seed("M"), 422, "70")

    def test_23(self):
        self.invalid("/policies/M/2", dict(self.seed("M"), regNumber="12345678"))

    def test_24(self):
        self.invalid("/policies/M/2", dict(self.seed("M"), premium="-1"))

    def test_25(self):
        self.invalid("/policies/M/2", dict(self.seed("M"), value="2.50"))

    def test_26(self):
        self.invalid("/policies/M/2", dict(self.seed("M"), yearOfManufacture="1990-13-01"))

    def test_27(self):
        row = self.seed("E")
        self.assertEqual((row["fundName"], row["sumAssured"]), ("LIONTMR", "12500"))

    def test_28(self):
        row = self.api(self.add("E"))
        self.assertEqual([row[k] for k in ("withProfits", "equities", "managedFund")], ["Y", "Y", "N"])

    def test_29(self):
        path = self.add("E")
        self.api(path, "PUT", dict(self.api(path), term="9"))
        self.assertEqual(self.api(path)["term"], "9")

    def test_30(self):
        self.delete(self.add("E"))

    def test_31(self):
        self.invalid("/policies/E/2", dict(self.seed("E"), equities="Z"))

    def test_32(self):
        self.invalid("/policies/E/2", dict(self.seed("E"), term="100"))

    def test_33(self):
        row = self.seed("H")
        self.assertEqual((row["propertyType"], row["bedrooms"]), ("HOUSE", "5"))

    def test_34(self):
        self.assertEqual(self.api(self.add("H", postcode="sw11aa"))["postcode"], "SW11AA")

    def test_35(self):
        path = self.add("H")
        self.api(path, "PUT", dict(self.api(path), value="120000"))
        self.assertEqual(self.api(path)["value"], "120000")

    def test_36(self):
        path = self.add("H")
        self.api(path.replace("/2/", "/1/"), "DELETE", status=404, code="01")
        self.assertEqual(self.api(path)["customerNumber"], "2")

    def test_37(self):
        self.invalid("/policies/H/2", dict(self.seed("H"), bedrooms="1000"))

    def test_38(self):
        self.api("/policies/H/6/7", status=404, code="01")
        self.assertIn("7", self.api("/health")["inconsistentPolicies"])

    def test_39(self):
        row = self.seed("C")
        self.assertEqual([row[k] for k in ("address", "firePeril", "firePremium")], ["TURF MOOR", "1", "44000"])

    def test_40(self):
        self.assertEqual(self.api(SEARCH + "policyNumber&value=10")[0]["address"], "HURSLEY PARK")

    def test_41(self):
        self.assertIn("10", [r["policyNumber"] for r in self.api(SEARCH + "customerNumber&value=1")])

    def test_42(self):
        self.assertIn("10", [r["policyNumber"] for r in self.api(SEARCH + "zipcode&value=so212jn")])

    def test_43(self):
        self.api(SEARCH + "zipcode&value=ZZ00ZZ", status=404, code="01")

    def test_44(self):
        self.api("/commercial", status=400, code="98")

    def test_45(self):
        path = self.add("C")
        search = SEARCH + "policyNumber&value=" + path.split("/")[-1]
        self.assertEqual(self.api(search)[0]["address"], "TURF MOOR")
        self.delete(path)
        self.api(search, status=404, code="01")

    def test_46(self):
        self.api("/policies/C/5/9", "PUT", self.seed("C"), 400, "99")

    def test_47(self):
        self.api("/policies/M/2/1", "PUT", dict(self.seed("M"), lastChanged=""), 400, "98")

    def test_48(self):
        self.api("/policies/X/2/1", status=400, code="99")

    def test_49(self):
        self.invalid("/customers", b"{")

    def test_50(self):
        with ThreadPoolExecutor(4) as pool:
            rows = list(pool.map(lambda _: self.api("/customers", "POST", ADA), range(4)))
        self.assertEqual(len({r["customerNumber"] for r in rows}), 4)
        for row in rows:
            self.assertEqual(self.api("/customers/" + row["customerNumber"]), row)


if __name__ == "__main__":
    result = unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(Functional))
    passed = result.testsRun - len(result.errors) - len(result.failures) - len(result.skipped)
    print(f"Passed {passed}/50 ({2 * passed}%), skipped {len(result.skipped)}")
    raise SystemExit(0 if result.testsRun == 50 and passed >= 45 and not result.skipped else 1)
