#!/usr/bin/env bash
# Read-only source checks for the common QuizMate C# layouts. No SDK required.
set -eu
cd -P "$(dirname "$0")/../../../.."
python3 -B - <<'PY'
from pathlib import Path
import re
import sys

root = Path("backend")
app = root / "QuizMate.Application"
api = root / "QuizMate.Api" / "Controllers"
domain = root / "QuizMate.Domain"
if not all(folder.is_dir() for folder in (app, api, domain)):
    sys.exit("Missing QuizMate source directories")

issues = []
files = [path for folder in (app, api, domain) for path in folder.rglob("*.cs")
         if not {"bin", "obj"}.intersection(path.parts)]
for path in sorted(files):
    rules = []
    if not path.is_relative_to(api):
        rules.append((r"\bDateTime\.UtcNow\b", "Use TimeProvider for application time"))
    if path.is_relative_to(app):
        rules.append((r"\bIFormFile\b", "Map uploads at the API boundary"))
        if path.name.endswith(("QueryService.cs", "PermissionChecker.cs")):
            rules.append((r"\b(?:IUnitOfWork|SaveChangesAsync|ExecuteUpdateAsync|ExecuteDeleteAsync)\b",
                          "Keep reads and permission checks free of writes"))
    elif path.is_relative_to(api):
        rules.append((r"\bI(?:UnitOfWork|\w+Repository|\w+CommandService|\w+QueryService)\b",
                      "Dispatch controller operations through CQRS"))
    lines = path.read_text(encoding="utf-8-sig").splitlines()
    for number, line in enumerate(lines, 1):
        code = line.partition("//")[0]
        for pattern, hint in rules:
            if re.search(pattern, code):
                issues.append(f"{path}:{number} {hint}")
        # Common block and expression lambda forms only. Ignore nested statements.
        if ".ExecuteTransactionAsync(" in code and "=>" in code:
            indent = re.match(r"\s*", line).group()
            end = code.strip()
            if not end.endswith(");"):
                end = next((part.strip() for part in lines[number:]
                            if part.startswith((indent + "}", indent + "    ,"))), "")
            if end.endswith(");") and "cancellationToken:" not in end:
                issues.append(f"{path}:{number} Pass a named cancellationToken to ExecuteTransactionAsync")

for issue in issues:
    print(issue)
print(f"Checked {len(files)} source files, {len(issues)} possible violations")
sys.exit(bool(issues) or not files)
PY
