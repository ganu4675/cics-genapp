"""Build the Actions job summary from the single-project Playwright JSON report."""
import json
import os
from pathlib import Path

report = Path("results.json")
url = os.environ.get("REPORT_URL")
print("## GenApp verification\n")
print(f"Revision {os.environ['GITHUB_SHA']} · [Cloud Run]({os.environ['BASE_URL']})\n")
if url:
    print(f"[Download HTML report, JSON and available failure evidence]({url})\n")
if not report.is_file():
    print("Playwright did not produce a report. Verification failed.")
    raise SystemExit(1)

data = json.loads(report.read_text())
stats = data["stats"]
passed = stats["expected"]
failed = stats["unexpected"] + stats["flaky"]
skipped = stats["skipped"]
total = passed + failed + skipped
percent = passed * 100 / total if total else 0
print(f"Run started {stats['startTime']}\n")
print("| Total | Passed | Failed | Skipped | Pass rate |")
print("|---|---|---|---|---|")
print(f"| {total} | {passed} | {failed} | {skipped} | {percent:.1f}% |\n")
for suite in data["suites"]:
    for spec in suite["specs"]:
        for test in spec["tests"]:
            if test["status"] != "expected":
                print(f"- {spec['title']} ({test['status']})")

complete = total == 20 and not data.get("errors") and bool(url)
outcome = os.environ.get("SUITE_OUTCOME")
if not complete or outcome not in {"success", "failure"} or (outcome == "failure" and not failed):
    print("\nIncomplete execution or report publication.")
    raise SystemExit(1)
if percent < 90:
    print("\nBelow the required 90% pass rate.")
    raise SystemExit(1)
