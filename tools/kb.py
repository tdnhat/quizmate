#!/usr/bin/env python3
"""QuizMate backend knowledge base generator, validator, and retrieval CLI.

Usage:
  python3 tools/kb.py generate
  python3 tools/kb.py check
  python3 tools/kb.py search <words...> [--kind ops|entities|events|jobs|hubs|dtos|pages] [--limit 25]
  python3 tools/kb.py show <id>
  python3 tools/kb.py resolve <VERB> <route>
  python3 tools/kb.py area <key>
  python3 tools/kb.py exemplar <pattern> [--lines 200]
"""
from __future__ import annotations

import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path
import re
import sys

try:
    import yaml
except ImportError:  # pragma: no cover
    yaml = None

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT / "backend"
KB = ROOT / "kb"
CATALOG = KB / "api" / "catalog.json"
DTOS = KB / "api" / "dtos.json"
OVERLAY = KB / "api" / "overlay.json"
DB_CATALOG = KB / "db" / "catalog.json"
REFERENCES = KB / "areas" / "references.json"
METRICS = KB / "areas" / "metrics.json"
INDEX = KB / "index" / "kb-index.json"

AREA_KEYS = (
    "account",
    "curriculum",
    "quizzes",
    "question-bank",
    "classrooms",
    "assignments",
    "quiz-sessions",
    "results",
    "analytics",
    "leaderboards",
    "websockets",
)

CONTROLLER_AREAS = {
    "AccountController": "account",
    "FamilyController": "account",
    "CurriculumController": "curriculum",
    "GradeController": "curriculum",
    "SubjectController": "curriculum",
    "TopicController": "curriculum",
    "QuestionBankController": "question-bank",
    "ClassroomController": "classrooms",
    "AssignmentController": "assignments",
    "AnalyticsController": "analytics",
    "QuizController": "quizzes",
    "QuizReviewController": "quizzes",
    "SavedQuizController": "quizzes",
    "QuizSessionController": "quiz-sessions",
    "ResultController": "results",
    "QuizLeaderboardController": "leaderboards",
}

PATH_AREA_SEGMENTS = [
    ("/Account/", "account"),
    ("/Identity/", "account"),
    ("/Curriculum/", "curriculum"),
    ("/QuestionBank/", "question-bank"),
    ("/Classrooms/", "classrooms"),
    ("/Assignments/", "assignments"),
    ("/Analytics/", "analytics"),
    ("/Quizzes/", "quizzes"),
    ("/QuizReviews/", "quizzes"),
    ("/SavedQuizzes/", "quizzes"),
    ("/QuizImages/", "quizzes"),
    ("/QuizGeneration/", "quizzes"),
    ("/QuizSessions/", "quiz-sessions"),
    ("/Results/", "results"),
    ("/Leaderboards/", "leaderboards"),
    ("/WebSockets/", "websockets"),
    ("/Hubs/", "websockets"),
]

ROUTING_ATTRS = {
    "Route",
    "ApiController",
    "HttpGet",
    "HttpPost",
    "HttpPut",
    "HttpDelete",
    "HttpPatch",
    "HttpHead",
    "HttpOptions",
    "Produces",
    "Consumes",
    "ProducesResponseType",
    "ApiExplorerSettings",
    "NonAction",
    "ActionName",
    "Obsolete",
    "SwaggerOperation",
    "SwaggerResponse",
}

VERBS = {
    "HttpGet": "GET",
    "HttpPost": "POST",
    "HttpPut": "PUT",
    "HttpDelete": "DELETE",
    "HttpPatch": "PATCH",
    "HttpHead": "HEAD",
    "HttpOptions": "OPTIONS",
}

PRIMITIVES = {
    "int",
    "uint",
    "long",
    "ulong",
    "short",
    "ushort",
    "byte",
    "sbyte",
    "bool",
    "string",
    "Guid",
    "DateTime",
    "DateTimeOffset",
    "decimal",
    "double",
    "float",
    "char",
    "DateOnly",
    "TimeOnly",
    "TimeSpan",
}

WRAPPERS = {
    "List",
    "IEnumerable",
    "IList",
    "ICollection",
    "IReadOnlyList",
    "IReadOnlyCollection",
    "Task",
    "ValueTask",
    "ActionResult",
    "IActionResult",
    "PagingResult",
    "PagingRequest",
    "Dictionary",
    "IDictionary",
    "HashSet",
    "object",
    "dynamic",
    "void",
    "FileResult",
    "FileStreamResult",
    "IFormFile",
    "JsonElement",
    "none",
    "Nullable",
}

PATH_PREFIXES = ("backend/", "docs/", "skills/", "tools/", "kb/")
WORD_LIMITS = {
    "digest": 2500,
    "architecture": 900,
    "area": 600,
    "pattern": 400,
}
REQUIRED_FRONTMATTER = {
    "architecture": ["kind", "title", "status", "owner", "updated", "related"],
    "area": [
        "kind",
        "area",
        "route_prefix",
        "style",
        "test_project",
        "exemplar",
        "owner",
        "status",
        "updated",
    ],
    "pattern": [
        "kind",
        "name",
        "applies_to",
        "exemplar",
        "architecture",
        "related",
        "owner",
        "status",
        "updated",
    ],
}

NS_RE = re.compile(r"^[ \t]*namespace[ \t]+([\w.]+)", re.M)
CLASS_RE = re.compile(
    r"^[ \t]*(?:public|internal|private|protected)?[ \t]*"
    r"(?:abstract[ \t]+|sealed[ \t]+|static[ \t]+)?(partial[ \t]+)?class[ \t]+(\w+)"
    r"(?:[ \t]*<[^>{;]*>)?(?:[ \t]*\([^)]*\))?(?:\s*:\s*([^{;]+?))?(?=\s*(?:\{|\bwhere\b|;))",
    re.M,
)
RECORD_RE = re.compile(
    r"^[ \t]*(?:public|internal|private|protected)?[ \t]*"
    r"(?:sealed[ \t]+)?(partial[ \t]+)?record[ \t]+(?:class[ \t]+|struct[ \t]+)?(\w+)"
    r"(?:[ \t]*\(([^)]*)\))?(?:\s*:\s*([^{;]+?))?(?=\s*(?:\{|\bwhere\b|;))",
    re.M,
)
METHOD_RE = re.compile(
    r"^[ \t]*public[ \t]+(?:static[ \t]+)?(?:virtual[ \t]+)?(?:override[ \t]+)?(?:async[ \t]+)?"
    r"([\w<>\[\],. ?]+?)[ \t]+(\w+)[ \t]*\(",
    re.M,
)
PROP_RE = re.compile(
    r"(?:^|[;{}\]])[ \t]*public[ \t]+(?!static\b|const\b|abstract\b|event\b|delegate\b)"
    r"(?:(virtual)[ \t]+)?(?:override[ \t]+)?(?:required[ \t]+)?"
    r"([\w<>\[\],. ?]+?)[ \t]+(\w+)[ \t]*\{[^}]*?\bget\b",
    re.M,
)
COLLECTION_RE = re.compile(
    r"^(?:ICollection|IList|List|HashSet|IEnumerable|IReadOnlyCollection|IReadOnlyList|ISet|Collection)<(.+)>$"
)
CONST_RE = re.compile(r"(?:internal|public|private|protected)?\s*(?:const|static readonly)\s+string\s+(\w+)\s*=\s*\$?@?\"([^\"]*)\"")
TYPE_POS_RE = re.compile(
    r"^[ \t]*(?:public|internal|private|protected)?[ \t]*(?:static[ \t]+)?(?:partial[ \t]+)?(?:class|record|struct)[ \t]+(\w+)",
    re.M,
)
GENERIC_PARAM_RE = re.compile(r"^T(?:[A-Z]\w*)?$")


def rel(p: Path) -> str:
    return p.relative_to(ROOT).as_posix()


def read(p: Path) -> str:
    return p.read_text(encoding="utf-8-sig")


def json_default(obj):
    if hasattr(obj, "isoformat"):
        return obj.isoformat()
    raise TypeError(f"Object of type {type(obj).__name__} is not JSON serializable")


def dump_json(obj) -> str:
    return json.dumps(obj, indent=2, ensure_ascii=False, sort_keys=False, default=json_default) + "\n"


def area_of(path: str, controller: str | None = None) -> str | None:
    if controller and controller in CONTROLLER_AREAS:
        return CONTROLLER_AREAS[controller]
    norm = "/" + path.lstrip("/")
    for seg, key in PATH_AREA_SEGMENTS:
        if seg in norm:
            return key
    return None


def frontmatter(text: str):
    if not text.startswith("---"):
        return None, text, "no YAML header"
    end = text.find("\n---", 3)
    if end < 0:
        return None, text, "unterminated YAML header"
    raw = text[3:end]
    body = text[end + 4:]
    if yaml is None:
        return None, body, "PyYAML is not installed (pip3 install pyyaml)"
    try:
        header = yaml.safe_load(raw) or {}
    except Exception as exc:  # noqa: BLE001
        return None, body, f"bad YAML header: {exc}"
    if not isinstance(header, dict):
        return None, body, "YAML header is not a mapping"
    return header, body, None


def iter_curated():
    for sub in ("architecture", "areas", "patterns"):
        d = KB / sub
        if not d.exists():
            continue
        for p in sorted(d.glob("*.md")):
            yield p


def csproj_for(file: Path) -> Path | None:
    d = file.parent
    while d != ROOT and d != d.parent:
        projs = [p for p in d.glob("*.csproj") if "Backup" not in p.name]
        if projs:
            return projs[0]
        d = d.parent
    return None


def split_args(s: str) -> list[str]:
    parts, depth, cur, instr = [], 0, "", False
    prev = ""
    for c in s:
        if c == '"' and prev != "\\":
            instr = not instr
        if not instr:
            if c in "([{<":
                depth += 1
            elif c in ")]}>" and not (c == ">" and prev == "="):
                depth = max(0, depth - 1)
            if c == "," and depth == 0:
                parts.append(cur.strip())
                cur = ""
                prev = c
                continue
        cur += c
        prev = c
    if cur.strip():
        parts.append(cur.strip())
    return parts


def find_block_end(text: str, open_idx: int) -> int:
    depth = 0
    i = open_idx
    n = len(text)
    while i < n:
        c = text[i]
        if c == '"':
            j = i + 1
            while j < n and text[j] != '"':
                if text[j] == "\\":
                    j += 1
                j += 1
            i = j
        elif c == "'" and i + 2 < n and text[i + 2] == "'":
            i += 2
        elif text.startswith("//", i):
            nl = text.find("\n", i)
            if nl < 0:
                return n
            i = nl
        elif text.startswith("/*", i):
            end_c = text.find("*/", i)
            i = (end_c + 1) if end_c >= 0 else n
        elif c == "{":
            depth += 1
        elif c == "}":
            depth -= 1
            if depth == 0:
                return i
        i += 1
    return n


def find_paren_end(text: str, open_idx: int) -> int:
    depth = 0
    i = open_idx
    n = len(text)
    instr = False
    prev = ""
    while i < n:
        c = text[i]
        if c == '"' and prev != "\\":
            instr = not instr
        elif not instr:
            if c == "(":
                depth += 1
            elif c == ")":
                depth -= 1
                if depth == 0:
                    return i
        prev = c
        i += 1
    return n


def split_attribute_list(a: str) -> list[str]:
    a = a.strip()
    if a.startswith("[") and a.endswith("]"):
        a = a[1:-1]
    parts, depth, cur, instr = [], 0, "", False
    prev = ""
    for c in a:
        if c == '"' and prev != "\\":
            instr = not instr
        if not instr:
            if c in "([":
                depth += 1
            elif c in ")]":
                depth -= 1
            if c == "," and depth == 0:
                parts.append(cur.strip())
                cur = ""
                prev = c
                continue
        cur += c
        prev = c
    if cur.strip():
        parts.append(cur.strip())
    return [p for p in parts if p]


def preceding_attributes_with_comments(text: str, pos: int) -> list[tuple[str, str]]:
    """Return [(attr_str, trailing_comment)] immediately preceding `pos`."""
    blocks: list[tuple[str, str]] = []
    buf: list[str] = []
    comment_buf = ""
    end = text.rfind("\n", 0, pos)
    while end > 0:
        start = text.rfind("\n", 0, end)
        line = text[start + 1 : end]
        end = start
        raw_s = line.strip()
        if raw_s == "" or raw_s.startswith("///") or raw_s.startswith("//"):
            if buf:
                break
            continue
        code_part, sep, comment_part = raw_s.partition("//")
        s = code_part.strip()
        comment = comment_part.strip() if sep else ""
        if s.endswith("]") and not s.startswith("["):
            buf.insert(0, s)
            if comment and not comment_buf:
                comment_buf = comment
            continue
        if s.startswith("["):
            buf.insert(0, s)
            full_attr = " ".join(buf)
            # Handle multiple [A][B] on one line
            for m in re.finditer(r"\[([^\]]+)\]", full_attr):
                for item in split_attribute_list(m.group(0)):
                    blocks.append((item, comment or comment_buf))
            buf = []
            comment_buf = ""
            continue
        break
    # Reverse order so top-most attribute comes first
    return list(reversed(blocks))


def attr_name(a: str) -> str:
    m = re.match(r"([\w.]+)", a)
    name = m.group(1) if m else a
    name = name.split(".")[-1]
    return name[:-9] if name.endswith("Attribute") else name


def attr_args(a: str) -> str:
    m = re.match(r"[\w.]+\s*\((.*)\)\s*$", a, re.S)
    return m.group(1).strip() if m else ""


def string_literal(expr: str) -> str | None:
    m = re.match(r'^\s*\$?@?"((?:[^"\\]|\\.)*)"\s*$', expr)
    return m.group(1) if m else None


def join_route(prefix: str, template: str) -> str:
    if template.startswith("~/"):
        return template[2:].lstrip("/")
    if template.startswith("/"):
        return template.lstrip("/")
    p, t = prefix.strip("/"), template.strip("/")
    if p and t:
        return f"{p}/{t}"
    return p or t


def unwrap_response(ret: str) -> str:
    r = ret.strip()
    r = re.sub(r"^\s*(async\s+)?", "", r)
    m = re.match(r"^(?:System\.Threading\.Tasks\.)?(?:Task|ValueTask)<(.+)>$", r)
    if m:
        r = m.group(1).strip()
    elif r in ("Task", "ValueTask", "void"):
        return "none"
    m = re.match(r"^ActionResult<(.+)>$", r)
    if m:
        r = m.group(1).strip()
    return r


def parse_params(raw: str, route: str) -> list[dict]:
    out = []
    route_names = set(re.findall(r"\{\*?(\w+)", route))
    for part in split_args(raw):
        if not part.strip():
            continue
        attrs = re.findall(r"\[([^\]]+)\]", part)
        rest = re.sub(r"\[[^\]]+\]", "", part).strip()
        rest = rest.split("=")[0].strip()
        toks = rest.split()
        if len(toks) < 2:
            continue
        ptype, pname = " ".join(toks[:-1]), toks[-1]
        if ptype.replace("?", "") == "CancellationToken":
            continue
        source = None
        for a in attrs:
            an = attr_name(a)
            if an.startswith("From"):
                source = an[4:].lower()
        if source is None:
            base = ptype.replace("?", "")
            if pname in route_names:
                source = "route"
            elif base in PRIMITIVES or (base.endswith("[]") and base[:-2] in PRIMITIVES):
                source = "query"
            elif base.startswith("IFormFile") or base.startswith("List<IFormFile"):
                source = "form"
            else:
                source = "body"
        out.append({"name": pname, "type": ptype, "source": source})
    return out


def type_names(type_expr: str) -> set[str]:
    names = set()
    for tok in re.findall(r"\b([A-Z]\w*)\b", type_expr):
        if tok not in PRIMITIVES and tok not in WRAPPERS:
            names.add(tok)
    return names


def route_slug(template: str) -> str:
    cleaned = re.sub(r"\{[^}]+\}", "", template).strip("/")
    cleaned = re.sub(r"[^a-zA-Z0-9_-]+", "-", cleaned).strip("-")
    return cleaned or "root"


class Scanner:
    def __init__(self, backend_dir: Path | None = None):
        self.backend_dir = backend_dir or BACKEND
        self.files: dict[str, str] = {}
        self.classes: dict[str, list[dict]] = defaultdict(list)
        self.records: dict[str, list[dict]] = defaultdict(list)
        self.by_name: dict[str, set[str]] = defaultdict(set)
        self.const_scoped: dict[tuple[str, str], set[str]] = defaultdict(set)
        self.const_any: dict[str, set[str]] = defaultdict(set)
        self._attrs: dict[str, list[tuple[str, str]]] = {}
        self._csproj: dict[str, str | None] = {}

    def load(self):
        if not self.backend_dir.exists():
            return
        for p in sorted(self.backend_dir.rglob("*.cs")):
            sp = p.as_posix()
            if (
                "/bin/" in sp
                or "/obj/" in sp
                or "/Migrations/" in sp
                or sp.endswith((".Designer.cs", ".g.cs", ".generated.cs", "ModelSnapshot.cs"))
            ):
                continue
            try:
                text = read(p)
            except Exception:  # noqa: BLE001
                continue
            r = rel(p)
            self.files[r] = text
            nsm = NS_RE.search(text)
            ns = nsm.group(1) if nsm else ""

            for m in CLASS_RE.finditer(text):
                bases = [b.strip() for b in split_args(m.group(3))] if m.group(3) else []
                bases_clean = [re.sub(r"\(.*\)", "", re.sub(r"<.*>", "", b)).strip().split(".")[-1] for b in bases]
                full = f"{ns}.{m.group(2)}" if ns else m.group(2)
                self.classes[full].append(
                    {
                        "name": m.group(2),
                        "ns": ns,
                        "file": r,
                        "pos": m.start(),
                        "bases": bases_clean,
                        "raw_bases": bases,
                        "partial": bool(m.group(1)),
                    }
                )
                self.by_name[m.group(2)].add(full)

            for m in RECORD_RE.finditer(text):
                bases = [b.strip() for b in split_args(m.group(4))] if m.group(4) else []
                bases_clean = [re.sub(r"<.*>", "", b).split(".")[-1] for b in bases]
                full = f"{ns}.{m.group(2)}" if ns else m.group(2)
                self.records[full].append(
                    {
                        "name": m.group(2),
                        "ns": ns,
                        "file": r,
                        "pos": m.start(),
                        "params": m.group(3) or "",
                        "bases": bases_clean,
                        "raw_bases": bases,
                        "partial": bool(m.group(1)),
                    }
                )
                self.by_name[m.group(2)].add(full)

            if "string" in text and ("const " in text or "static readonly" in text):
                types = [(tm.start(), tm.group(1)) for tm in TYPE_POS_RE.finditer(text)]
                for cm in CONST_RE.finditer(text):
                    owner = ""
                    for pos, tname in types:
                        if pos < cm.start():
                            owner = tname
                        else:
                            break
                    self.const_scoped[(owner, cm.group(1))].add(cm.group(2))
                    self.const_any[cm.group(1)].add(cm.group(2))

    def resolve_base(self, simple: str, ns: str) -> str | None:
        cands = self.by_name.get(simple)
        if not cands:
            return None
        if len(cands) == 1:
            return next(iter(cands))

        def score(full: str):
            other = full.rsplit(".", 1)[0]
            n = 0
            for a, b in zip(ns.split("."), other.split(".")):
                if a != b:
                    break
                n += 1
            return n

        return max(sorted(cands), key=score)

    def bases_of(self, full: str) -> list[str]:
        out = []
        for d in self.classes.get(full, []):
            for b in d["bases"]:
                if b in ("ControllerBase", "Controller", "Hub", "BaseJob"):
                    out.append(b)
                else:
                    r = self.resolve_base(b, d["ns"])
                    if r:
                        out.append(r)
        return out

    def is_controller(self, full: str, seen=None) -> bool:
        if full in ("ControllerBase", "Controller"):
            return True
        seen = seen or set()
        if full in seen or full not in self.classes:
            return False
        seen.add(full)
        return any(self.is_controller(b, seen) for b in self.bases_of(full))

    def own_attrs(self, full: str) -> list[tuple[str, str]]:
        if full not in self._attrs:
            own: list[tuple[str, str]] = []
            for d in self.classes.get(full, []):
                own.extend(preceding_attributes_with_comments(self.files[d["file"]], d["pos"]))
            self._attrs[full] = own
        return self._attrs[full]

    def class_attrs(self, full: str, seen=None) -> list[tuple[str, str]]:
        seen = seen or set()
        if full in seen or full not in self.classes:
            return []
        seen.add(full)
        inherited: list[tuple[str, str]] = []
        for b in self.bases_of(full):
            inherited.extend(self.class_attrs(b, seen))
        return self.own_attrs(full) + [(a, c) for a, c in inherited if attr_name(a) != "ApiController"]

    def resolve_expr(self, expr: str) -> tuple[str, bool]:
        expr = expr.strip()
        lit = string_literal(expr)
        if lit is not None:
            return lit, True
        nm = re.match(r"^nameof\s*\(\s*([\w.]+)\s*\)$", expr)
        if nm:
            return nm.group(1).split(".")[-1], True
        parts = expr.split(".")
        name = parts[-1]
        vals = self.const_scoped.get((parts[-2], name)) if len(parts) >= 2 else None
        if not vals:
            vals = self.const_any.get(name)
        if vals and len(vals) == 1:
            return next(iter(vals)), True
        return expr, False

    def class_route_prefixes(self, full: str) -> tuple[list[str], bool]:
        attrs = [a for a, _ in self.own_attrs(full) if attr_name(a) == "Route"]
        prefixes, ok_all = [], True
        for a in attrs:
            args = split_args(attr_args(a))
            if args:
                val, ok = self.resolve_expr(args[0])
                prefixes.append(val)
                ok_all = ok_all and ok
        return prefixes or [""], ok_all

    def controller_style(self, full: str) -> str:
        for d in self.classes[full]:
            text = self.files[d["file"]]
            open_idx = text.find("{", d["pos"])
            if open_idx < 0:
                continue
            body = text[open_idx : find_block_end(text, open_idx)]
            if "ICommandDispatcher" in body or "IQueryDispatcher" in body:
                return "cqrs"
        return "service"

    def csproj(self, file: str) -> str | None:
        d = (ROOT / file).parent
        key = d.as_posix()
        if key not in self._csproj:
            cp = csproj_for(ROOT / file)
            self._csproj[key] = rel(cp) if cp else None
        return self._csproj[key]

    def scan_controllers(self) -> list[dict]:
        ops: list[dict] = []
        for full, decls in self.classes.items():
            if not self.is_controller(full):
                continue
            name = decls[0]["name"]
            decl_texts = [self.files[d["file"]] for d in decls]
            if all(re.search(r"abstract\s+(?:partial\s+)?class\s+" + re.escape(name) + r"\b", t) for t in decl_texts):
                continue
            prefixes, prefix_ok = self.class_route_prefixes(full)
            cattrs = self.class_attrs(full)
            style = self.controller_style(full)
            class_has_auth = any(attr_name(a) == "Authorize" for a, _ in cattrs)
            class_anon = any(attr_name(a) == "AllowAnonymous" for a, _ in cattrs)
            class_auth = [a for a, _ in cattrs if attr_name(a) not in ROUTING_ATTRS]

            for d in decls:
                text = self.files[d["file"]]
                open_idx = text.find("{", d["pos"])
                if open_idx < 0:
                    continue
                end = find_block_end(text, open_idx)
                body = text[open_idx:end]
                offset = open_idx
                for mm in METHOD_RE.finditer(body):
                    ret, action = mm.group(1).strip(), mm.group(2)
                    if action == name or ret in ("class", "record", "struct", "enum", "interface"):
                        continue
                    abs_pos = offset + mm.start()
                    mattrs = preceding_attributes_with_comments(text, abs_pos)
                    if any(attr_name(a) == "NonAction" for a, _ in mattrs):
                        continue
                    verbs = [(a, comment, VERBS[attr_name(a)]) for a, comment in mattrs if attr_name(a) in VERBS]
                    if not verbs:
                        continue
                    pstart = offset + mm.end()
                    pend = find_paren_end(text, pstart - 1)
                    params_raw = text[pstart:pend]
                    method_routes = [a for a, _ in mattrs if attr_name(a) == "Route"]

                    for a, comment, verb in verbs:
                        args = split_args(attr_args(a))
                        template, ok, opname = "", True, None
                        for arg in args:
                            if re.match(r"^\s*Name\s*=", arg):
                                rhs = arg.split("=", 1)[1].strip()
                                val, ok_name = self.resolve_expr(rhs)
                                opname = val if ok_name else rhs
                            elif re.match(r"^\s*\w+\s*=", arg):
                                continue
                            else:
                                template, ok = self.resolve_expr(arg)
                        if not template and method_routes:
                            route_args = split_args(attr_args(method_routes[0]))
                            if route_args:
                                template, ok2 = self.resolve_expr(route_args[0])
                                ok = ok and ok2
                        is_compat = "compatibility" in comment.lower()
                        for prefix in prefixes:
                            route = join_route(prefix, template)
                            params = parse_params(params_raw, route)
                            manon = any(attr_name(x) == "AllowAnonymous" for x, _ in mattrs)
                            mhas_auth = any(attr_name(x) == "Authorize" for x, _ in mattrs)
                            mauth = [x for x, _ in mattrs if attr_name(x) not in ROUTING_ATTRS]
                            auth_attrs = sorted(set(class_auth + mauth))
                            anonymous = bool(manon or (not mhas_auth and (class_anon or not class_has_auth)))
                            roles = []
                            policy = None
                            for x in auth_attrs:
                                if attr_name(x) == "Authorize":
                                    rm = re.search(r"Roles\s*=\s*([\w.]+|\"[^\"]*\")", x)
                                    if rm:
                                        rval, rok = self.resolve_expr(rm.group(1))
                                        roles.extend(r.strip() for r in rval.split(",") if r.strip())
                                    pm = re.search(r"Policy\s*=\s*([\w.]+|\"[^\"]*\")", x)
                                    if pm:
                                        pval, _ = self.resolve_expr(pm.group(1))
                                        policy = pval
                            ctrl_short = name[:-10] if name.endswith("Controller") else name
                            area = area_of(d["file"], name) or "unknown"
                            entry = {
                                "operationId": None,
                                "area": area,
                                "project": self.csproj(d["file"]),
                                "controller": name,
                                "action": action,
                                "file": d["file"],
                                "verb": verb,
                                "route": route,
                                "params": params,
                                "response": unwrap_response(ret),
                                "auth": {
                                    "anonymous": anonymous,
                                    "roles": sorted(set(roles)),
                                    "policy": policy,
                                    "attributes": [
                                        x for x in auth_attrs if attr_name(x) not in ("Authorize", "AllowAnonymous")
                                    ],
                                },
                                "style": style,
                            }
                            if is_compat:
                                entry["compatibility"] = True
                            if opname:
                                entry["routeName"] = opname
                                entry["operationId"] = f"{ctrl_short}.{opname}" if "." not in opname else opname
                                entry["operationIdExplicit"] = True
                            else:
                                base_id = f"{ctrl_short}.{action}"
                                if is_compat:
                                    entry["operationId"] = f"{base_id}.{route_slug(template)}"
                                else:
                                    entry["operationId"] = base_id
                            if not (ok and prefix_ok):
                                entry["unresolved"] = "route template uses a non-literal expression"
                            ops.append(entry)

        # Ensure unique operationIds
        counts = Counter(e["operationId"] for e in ops)
        for e in ops:
            if counts[e["operationId"]] > 1:
                e["operationId"] = f"{e['operationId']}.{e['verb'].lower()}"
        counts = Counter(e["operationId"] for e in ops)
        seen: Counter = Counter()
        for e in ops:
            oid = e["operationId"]
            if counts[oid] > 1:
                seen[oid] += 1
                if seen[oid] > 1:
                    e["operationId"] = f"{oid}.{seen[oid]}"
            e.pop("operationIdExplicit", None)

        ops.sort(key=lambda e: (e["area"], e["route"], e["verb"], e["operationId"]))
        return ops


# ----------------------------------------------------------------------------- DB & DTO scanner

def class_body(text: str, pos: int) -> str:
    open_idx = text.find("{", pos)
    if open_idx < 0:
        return ""
    return text[open_idx + 1 : find_block_end(text, open_idx)]


def class_props(text: str, pos: int) -> list[dict]:
    body = class_body(text, pos)
    return [{"virtual": bool(m.group(1)), "type": m.group(2).strip(), "name": m.group(3)} for m in PROP_RE.finditer(body)]


def split_props(props: list[dict], entity_names: set[str]) -> tuple[list[dict], list[dict]]:
    columns, navs = [], []
    for p in props:
        t = p["type"]
        cm = COLLECTION_RE.match(t)
        if cm:
            inner = cm.group(1).strip().rstrip("?")
            if inner in PRIMITIVES or (inner not in entity_names and not p["virtual"]):
                columns.append({"name": p["name"], "type": t})
            else:
                navs.append({"name": p["name"], "type": inner, "many": True})
            continue
        base = t.rstrip("?")
        if base in entity_names or (
            p["virtual"]
            and base not in PRIMITIVES
            and not base.endswith("[]")
            and not GENERIC_PARAM_RE.match(base)
        ):
            navs.append({"name": p["name"], "type": base, "many": False})
        else:
            columns.append({"name": p["name"], "type": t})
    return columns, navs


def lambda_member(expr: str) -> list[str]:
    m = re.search(r"=>\s*new\s*\{([^}]*)\}", expr)
    if m:
        return re.findall(r"\.(\w+)", m.group(1))
    m = re.search(r"=>\s*\w+\.(\w+)", expr)
    return [m.group(1)] if m else []


def split_statements(body: str) -> list[str]:
    stmts, cur, depth, instr = [], [], 0, False
    prev = ""
    i, n = 0, len(body)
    while i < n:
        c = body[i]
        if not instr and body.startswith("//", i):
            nl = body.find("\n", i)
            i = nl + 1 if nl >= 0 else n
            continue
        if c == '"' and prev != "\\":
            instr = not instr
        elif not instr:
            if c == "{":
                depth += 1
            elif c == "}":
                depth = max(0, depth - 1)
            elif c == ";" and depth == 0:
                stmts.append("".join(cur).strip())
                cur = []
                prev = c
                i += 1
                continue
        cur.append(c)
        prev = c
        i += 1
    if cur:
        tail = "".join(cur).strip()
        if tail:
            stmts.append(tail)
    return stmts


def parse_entity_config(body: str, sc: Scanner) -> dict:
    out = {
        "table": None,
        "schema": None,
        "key": [],
        "columns": {},
        "indexes": [],
        "check_constraints": [],
        "foreign_keys": [],
        "many_fks": [],
        "query_filter": False,
    }
    for s in split_statements(body):
        if not s:
            continue
        m = re.search(r"\.ToTable\(\s*\"(\w+)\"(?:\s*,\s*\"(\w+)\")?", s)
        if m:
            out["table"], out["schema"] = m.group(1), m.group(2)
        for cm in re.finditer(r"HasCheckConstraint\(\s*\"([^\"]+)\"", s):
            if cm.group(1) not in out["check_constraints"]:
                out["check_constraints"].append(cm.group(1))
        if ".HasQueryFilter(" in s:
            out["query_filter"] = True
        if ".HasKey(" in s:
            keys = lambda_member(s[s.find(".HasKey(") + 8 :])
            if keys:
                out["key"] = keys
        pm = re.search(r"\.Property(?:<([^>]+)>)?\(([^)]*)\)", s)
        if pm:
            names = lambda_member(pm.group(2))
            if not names:
                lit = string_literal(pm.group(2))
                if lit:
                    names = [lit]
            if names:
                col = out["columns"].setdefault(names[0], {})
                cn = re.search(r"\.HasColumnName\(\s*\"([^\"]+)\"", s)
                if cn:
                    col["column"] = cn.group(1)
                lm = re.search(r"\.HasMaxLength\(\s*(\d+)", s)
                if lm:
                    col["max_length"] = int(lm.group(1))
                if ".IsRequired()" in s:
                    col["required"] = True
                tm = re.search(r"\.HasColumnType\(\s*\"([^\"]+)\"", s)
                if tm:
                    col["column_type"] = tm.group(1)
                if ".HasConversion<string>()" in s or "EnumToStringConverter" in s:
                    col["stored_as"] = "string"
                if ".IsRowVersion()" in s:
                    col["row_version"] = True
        if ".HasIndex(" in s:
            props = lambda_member(s[s.find(".HasIndex(") + 10 :])
            idx: dict = {"properties": props, "unique": ".IsUnique()" in s}
            nm = re.search(r"\.HasDatabaseName\(\s*([^)]+)\)", s)
            if nm:
                val, ok = sc.resolve_expr(nm.group(1))
                idx["name"] = val if ok else nm.group(1).strip()
            fm = re.search(r"\.HasFilter\(\s*\"([^\"]+)\"", s)
            if fm:
                idx["filter"] = fm.group(1)
            if props:
                out["indexes"].append(idx)
        if ".HasOne" in s and ".HasForeignKey" in s:
            has_one_match = re.search(r"\.HasOne(?:<([\w.]+)>)?\(([^)]*)\)", s)
            nav = lambda_member(has_one_match.group(2)) if has_one_match else []
            explicit_target = has_one_match.group(1).split(".")[-1] if has_one_match and has_one_match.group(1) else None
            fk_at = s.find(".HasForeignKey")
            fk = lambda_member(s[fk_at + 14 :])
            holder = re.match(r"\.HasForeignKey<([\w.]+)>", s[fk_at:])
            inverse = lambda_member(s[s.find(".WithOne(") + 9 :]) if ".WithOne(" in s else []
            entry: dict = {"navigation": nav[0] if nav else None, "properties": fk}
            if explicit_target:
                entry["target"] = explicit_target
            if holder:
                entry["holder"] = holder.group(1).split(".")[-1]
                entry["inverse"] = inverse[0] if inverse else None
            cn = re.search(r"\.HasConstraintName\(\s*\"([^\"]+)\"", s)
            if cn:
                entry["constraint_name"] = cn.group(1)
            dm = re.search(r"OnDelete\(DeleteBehavior\.(\w+)\)", s)
            if dm:
                entry["on_delete"] = dm.group(1)
            out["foreign_keys"].append(entry)
        elif ".HasMany" in s and ".HasForeignKey" in s:
            coll = lambda_member(s[s.find(".HasMany(") + 9 :]) if ".HasMany(" in s else []
            inverse = lambda_member(s[s.find(".WithOne(") + 9 :]) if ".WithOne(" in s else []
            fk = lambda_member(s[s.find(".HasForeignKey") + 14 :])
            entry = {
                "collection": coll[0] if coll else None,
                "inverse": inverse[0] if inverse else None,
                "properties": fk,
            }
            cn = re.search(r"\.HasConstraintName\(\s*\"([^\"]+)\"", s)
            if cn:
                entry["constraint_name"] = cn.group(1)
            dm = re.search(r"OnDelete\(DeleteBehavior\.(\w+)\)", s)
            if dm:
                entry["on_delete"] = dm.group(1)
            if fk:
                out["many_fks"].append(entry)
    return out


def merge_cfg(a: dict, b: dict) -> dict:
    if not a:
        return b
    if not b:
        return a
    out = dict(a)
    for k, v in b.items():
        if k == "columns":
            cols = dict(out.get("columns") or {})
            for col_name, meta in v.items():
                cols[col_name] = {**cols.get(col_name, {}), **meta}
            out["columns"] = cols
        elif isinstance(v, list):
            out[k] = list(out.get(k) or []) + [x for x in v if x not in (out.get(k) or [])]
        elif v:
            out[k] = v
    return out


def link_relationships(entities: list[dict]) -> None:
    by_key = {(e["context"], e["name"]): e for e in entities}

    def nav_type(e, nav):
        for n in e["navigations"]:
            if n["name"] == nav:
                return n["type"]
        return None

    for e in entities:
        kept = []
        for f in e["foreign_keys"]:
            holder = f.pop("holder", None)
            inverse = f.pop("inverse", None)
            if holder and holder != e["name"]:
                other = by_key.get((e["context"], holder))
                if other:
                    moved = {
                        "properties": f["properties"],
                        "navigation": inverse,
                        "target": e["name"],
                        "declared_on": e["name"],
                    }
                    for k in ("on_delete", "constraint_name"):
                        if k in f:
                            moved[k] = f[k]
                    other["foreign_keys"].append(moved)
                    continue
            if not f.get("target"):
                f["target"] = nav_type(e, f.get("navigation")) if f.get("navigation") else None
            kept.append(f)
        e["foreign_keys"] = kept

    for e in entities:
        for m in e.pop("_many_fks", []):
            child_type = nav_type(e, m.get("collection"))
            child = by_key.get((e["context"], child_type)) if child_type else None
            if not child:
                continue
            if any(set(f["properties"]) == set(m["properties"]) for f in child["foreign_keys"]):
                continue
            moved = {
                "properties": m["properties"],
                "navigation": m.get("inverse"),
                "target": e["name"],
                "declared_on": e["name"],
            }
            for k in ("on_delete", "constraint_name"):
                if k in m:
                    moved[k] = m[k]
            child["foreign_keys"].append(moved)

    for e in entities:
        cols = {c["name"] for c in e["columns"]} | set(e["inherited_columns"])
        have_nav = {f.get("navigation") for f in e["foreign_keys"]}
        have_props = {tuple(f["properties"]) for f in e["foreign_keys"]}
        for n in e["navigations"]:
            if n["many"] or n["name"] in have_nav:
                continue
            for cand in (n["name"] + "Id", n["type"] + "Id"):
                if cand in cols and (cand,) not in have_props:
                    e["foreign_keys"].append(
                        {"properties": [cand], "navigation": n["name"], "target": n["type"], "source": "convention"}
                    )
                    have_props.add((cand,))
                    break
        for f in e["foreign_keys"]:
            if "target" not in f:
                f["target"] = nav_type(e, f.get("navigation")) if f.get("navigation") else None

    refs: dict[tuple[str, str], list] = defaultdict(list)
    for e in entities:
        for f in e["foreign_keys"]:
            if f.get("target"):
                refs[(e["context"], f["target"])].append({"entity": e["name"], "properties": f["properties"]})
    for e in entities:
        e["referenced_by"] = sorted(refs.get((e["context"], e["name"]), []), key=lambda r: (r["entity"], r["properties"]))


class DbScanner:
    def __init__(self, sc: Scanner):
        self.sc = sc
        self.model_names: set[str] = set()

    def decls(self, full: str) -> list[dict]:
        return self.sc.classes.get(full, [])

    def raw_bases(self, full: str) -> list[str]:
        out = []
        for d in self.decls(full):
            out.extend(d["bases"])
        return out

    def chain(self, full: str, seen=None) -> list[str]:
        seen = seen or set()
        if full in seen or full not in self.sc.classes:
            return []
        seen.add(full)
        out = []
        for d in self.decls(full):
            for b in d["bases"]:
                out.append(b)
                r = self.sc.resolve_base(b, d["ns"])
                if r and r != full:
                    out.extend(self.chain(r, seen))
        return out

    def is_abstract(self, full: str) -> bool:
        return any(
            re.match(r"[ \t]*(?:public|internal)?[ \t]*abstract\b", self.sc.files[d["file"]][d["pos"] : d["pos"] + 60])
            for d in self.decls(full)
        )

    def props_of(self, full: str) -> list[dict]:
        props, seen = [], set()
        for d in self.decls(full):
            for p in class_props(self.sc.files[d["file"]], d["pos"]):
                if p["name"] not in seen:
                    seen.add(p["name"])
                    props.append(p)
        return props

    def inherited_props(self, full: str, seen=None) -> list[dict]:
        seen = seen or {full}
        out = []
        for d in self.decls(full):
            for b in d["bases"]:
                r = self.sc.resolve_base(b, d["ns"])
                if r and r not in seen:
                    seen.add(r)
                    out.extend(self.props_of(r))
                    out.extend(self.inherited_props(r, seen))
        return out

    def files_of(self, full: str) -> list[str]:
        return sorted({d["file"] for d in self.decls(full)})

    def primary_file_of(self, full: str) -> str | None:
        ds = self.decls(full)
        if not ds:
            return None
        for d in ds:
            if class_props(self.sc.files[d["file"]], d["pos"]):
                return d["file"]
        return ds[0]["file"]

    def pick(self, simple: str, ns_hint: str, exclude_files=()) -> str | None:
        cands = sorted(
            c
            for c in self.sc.by_name.get(simple, set())
            if c in self.sc.classes and not any(d["file"] in exclude_files for d in self.decls(c))
        )
        if not cands:
            return None
        if len(cands) == 1:
            return cands[0]

        def score(full: str):
            other = full.rsplit(".", 1)[0]
            n = 0
            for a, b in zip(ns_hint.split("."), other.split(".")):
                if a != b:
                    break
                n += 1
            has_props = 1 if any(class_props(self.sc.files[d["file"]], d["pos"]) for d in self.decls(full)) else 0
            return (n, has_props, -len(full), full)

        return max(cands, key=score)

    def contexts(self) -> list[dict]:
        found = set()
        for full, ds in sorted(self.sc.classes.items()):
            if any(re.search(r"DbContext$", b, re.I) for b in self.raw_bases(full)):
                text = "".join(self.sc.files[d["file"]] for d in ds)
                if "DbSet<" in text or "ApplyConfigurationsFromAssembly" in text:
                    found.add(full)
        out = []
        for full in sorted(found):
            d = self.decls(full)[0]
            proj = csproj_for(ROOT / d["file"])
            out.append(
                {
                    "name": d["name"],
                    "class": d["name"],
                    "full": full,
                    "file": d["file"],
                    "ns": d["ns"],
                    "project": rel(proj) if proj else None,
                }
            )
        return out

    def configs_by_project(self) -> dict[str, list[tuple[str, str]]]:
        out = defaultdict(list)
        for r, text in self.sc.files.items():
            for m in re.finditer(r"IEntityTypeConfiguration<([\w.<>]+)>", text):
                proj = csproj_for(ROOT / r)
                if proj:
                    out[rel(proj)].append((m.group(1).split(".")[-1], r))
        return out

    def config_body_of(self, config_file: str, entity: str) -> str:
        text = self.sc.files[config_file]
        m = re.search(r"void\s+Configure\s*\(\s*EntityTypeBuilder<" + re.escape(entity) + r">[^)]*\)", text)
        if not m:
            return ""
        return class_body(text, m.end())

    def entities(self) -> tuple[list[dict], list[dict]]:
        ctxs = self.contexts()
        configs = self.configs_by_project()
        per_ctx: dict[str, dict[str, dict]] = {}
        for ctx in ctxs:
            items: dict[str, dict] = {}
            text = "".join(self.sc.files[d["file"]] for d in self.decls(ctx["full"]))
            for m in re.finditer(r"DbSet<([\w.]+)>\s+(\w+)", text):
                ename = m.group(1).split(".")[-1]
                dbset_prop = m.group(2)
                if GENERIC_PARAM_RE.match(ename):
                    continue
                it = items.setdefault(ename, {"sources": set(), "config": None, "cfg": {}, "dbset_table": None})
                it["sources"].add("dbset")
                it["dbset_table"] = dbset_prop
            if "ApplyConfigurationsFromAssembly" in text and ctx["project"]:
                for ename, cfg_file in configs.get(ctx["project"], []):
                    # Skip Identity framework types unless declared in our Domain project
                    if "<" in ename and not self.sc.by_name.get(ename):
                        continue
                    it = items.setdefault(ename, {"sources": set(), "config": None, "cfg": {}, "dbset_table": None})
                    it["sources"].add("configuration")
                    it["config"] = cfg_file
                    it["cfg"] = merge_cfg(it["cfg"], parse_entity_config(self.config_body_of(cfg_file, ename), self.sc))
            per_ctx[ctx["name"]] = items

        entity_names = {n for items in per_ctx.values() for n in items}
        out = []
        for ctx in ctxs:
            cfg_files = {it["config"] for it in per_ctx[ctx["name"]].values() if it["config"]}
            for name, it in sorted(per_ctx[ctx["name"]].items()):
                if GENERIC_PARAM_RE.match(name):
                    continue
                full = self.pick(name, ctx["ns"], exclude_files=cfg_files | {ctx["file"]})
                if full is None:
                    continue
                props = self.props_of(full)
                inherited = self.inherited_props(full)
                columns, navs = split_props(props, entity_names)
                base_cols, _ = split_props(inherited, entity_names)
                cfg = it["cfg"] or {}
                for c in columns:
                    extra = (cfg.get("columns") or {}).get(c["name"])
                    if extra:
                        c.update(extra)
                bases = [b for b in self.raw_bases(full)]
                files = self.files_of(full)
                primary_file = self.primary_file_of(full)
                default_table = "AspNetUsers" if name == "AppUser" else (it.get("dbset_table") or f"{name}s")
                entry = {
                    "name": name,
                    "full": full,
                    "context": ctx["name"],
                    "area": area_of(primary_file or "") or "unknown",
                    "table": cfg.get("table") or default_table,
                    "table_source": "explicit" if cfg.get("table") else "convention",
                    "base": bases[0] if bases else None,
                    "file": primary_file,
                    "files": files,
                    "config": it["config"],
                    "registered_by": sorted(it["sources"]),
                    "key": cfg.get("key") or (["Id"] if any(c["name"] == "Id" for c in columns + base_cols) else []),
                    "columns": columns,
                    "inherited_columns": [c["name"] for c in base_cols],
                    "navigations": navs,
                    "indexes": cfg.get("indexes") or [],
                    "check_constraints": cfg.get("check_constraints") or [],
                    "foreign_keys": cfg.get("foreign_keys") or [],
                    "query_filter": bool(cfg.get("query_filter")),
                    "_many_fks": cfg.get("many_fks") or [],
                }
                out.append(entry)
        link_relationships(out)
        return ctxs, out

    def record_fields(self, rec_decl: dict) -> list[dict]:
        fields = []
        seen = set()
        for pm in re.finditer(r"([\w<>\[\],. ?]+?)\s+(\w+)\s*(?:=[^,)]*)?(?:,|$)", rec_decl["params"]):
            fn = pm.group(2)
            if fn not in seen:
                seen.add(fn)
                fields.append({"name": fn, "type": pm.group(1).strip()})
        for p in class_props(self.sc.files[rec_decl["file"]], rec_decl["pos"]):
            if p["name"] not in seen:
                seen.add(p["name"])
                fields.append({"name": p["name"], "type": p["type"]})
        return fields

    def events(self) -> list[dict]:
        handlers: dict[str, list[dict]] = defaultdict(list)
        for r, text in self.sc.files.items():
            decls = [(m.start(), m.group(2)) for m in CLASS_RE.finditer(text)]
            for m in re.finditer(r"\bIDomainEventHandler<([\w.]+)>", text):
                owner = None
                for pos, name in decls:
                    if pos < m.start():
                        owner = name
                    else:
                        break
                if owner:
                    ev = m.group(1).split(".")[-1]
                    if not any(h["class"] == owner and h["file"] == r for h in handlers[ev]):
                        handlers[ev].append({"class": owner, "file": r})

        out = []
        # Events declared as records
        for full, ds in self.sc.records.items():
            name = ds[0]["name"]
            bases = [b for d in ds for b in d["bases"]]
            if "IDomainEvent" not in bases and not name.endswith("DomainEvent"):
                continue
            file = ds[0]["file"]
            out.append(
                {
                    "name": name,
                    "full": full,
                    "kind": "domain",
                    "area": area_of(file) or "unknown",
                    "file": file,
                    "base": bases[0] if bases else None,
                    "fields": self.record_fields(ds[0]),
                    "handlers": sorted(handlers.get(name, []), key=lambda h: h["file"]),
                }
            )
        # Events declared as classes
        for full, ds in self.sc.classes.items():
            name = ds[0]["name"]
            if "Handler" in name or self.is_abstract(full):
                continue
            chain = self.chain(full)
            if "IDomainEvent" not in chain and not name.endswith("DomainEvent"):
                continue
            file = self.primary_file_of(full)
            out.append(
                {
                    "name": name,
                    "full": full,
                    "kind": "domain",
                    "area": area_of(file or "") or "unknown",
                    "file": file,
                    "base": (self.raw_bases(full) or [None])[0],
                    "fields": [{"name": p["name"], "type": p["type"]} for p in self.props_of(full)],
                    "handlers": sorted(handlers.get(name, []), key=lambda h: h["file"]),
                }
            )
        return sorted(out, key=lambda e: (e["area"], e["name"]))

    def jobs(self) -> list[dict]:
        recurring: dict[str, list[str]] = defaultdict(list)
        for _, text in self.sc.files.items():
            for m in re.finditer(r"AddOrUpdate<([\w.]+)>\s*\(", text):
                open_idx = m.end() - 1
                args = text[open_idx + 1 : find_paren_end(text, open_idx)]
                sched_m = re.search(r"Cron\.\w+\([^)]*\)", args)
                if sched_m:
                    sched = sched_m.group(0)
                else:
                    arg_parts = split_args(args)
                    sched = arg_parts[2].strip() if len(arg_parts) >= 3 else "?"
                recurring[m.group(1).split(".")[-1]].append(sched)

        out = []
        for full, ds in self.sc.classes.items():
            name = ds[0]["name"]
            if self.is_abstract(full):
                continue
            chain = self.chain(full)
            if "BaseJob" not in chain:
                continue
            file = self.primary_file_of(full)
            if file and "/QuizMate.IntegrationTests/" in ("/" + file):
                continue
            schedules = list(recurring.get(name, []))
            for attribute, _ in self.sc.own_attrs(full):
                if attr_name(attribute) == "RecurringJob":
                    args = split_args(attr_args(attribute))
                    if len(args) >= 2:
                        schedule = args[1].strip()
                        schedules.append(string_literal(schedule) or schedule)
            entry: dict = {
                "name": name,
                "full": full,
                "area": area_of(file or "") or "unknown",
                "file": file,
                "base": (self.raw_bases(full) or [None])[0],
            }
            if schedules:
                entry["recurring"] = sorted(set(schedules))
            out.append(entry)
        return sorted(out, key=lambda j: (j["area"], j["name"]))

    def hubs(self) -> list[dict]:
        # Discover MapHub<T>(...) calls
        hub_routes: dict[str, str] = {}
        for _, text in self.sc.files.items():
            for m in re.finditer(r"MapHub<([\w.]+)>\(\s*([^)]+)\)", text):
                hub_name = m.group(1).split(".")[-1]
                val, ok = self.sc.resolve_expr(m.group(2))
                hub_routes[hub_name] = val if ok else m.group(2).strip()

        out = []
        for full, ds in self.sc.classes.items():
            name = ds[0]["name"]
            if self.is_abstract(full):
                continue
            if "Hub" not in self.chain(full):
                continue
            file = ds[0]["file"]
            text = self.sc.files[file]
            open_idx = text.find("{", ds[0]["pos"])
            body = text[open_idx : find_block_end(text, open_idx)] if open_idx >= 0 else ""
            methods = [mm.group(2) for mm in METHOD_RE.finditer(body) if mm.group(2) != name]
            attrs = [a for a, _ in self.sc.own_attrs(full)]
            out.append(
                {
                    "name": name,
                    "full": full,
                    "area": area_of(file) or "websockets",
                    "route": hub_routes.get(name),
                    "file": file,
                    "auth": attrs,
                    "methods": methods,
                }
            )
        return sorted(out, key=lambda h: h["name"])

    def dtos(self, catalog: dict) -> dict:
        wanted: set[str] = set()
        for o in catalog["operations"]:
            for p in o["params"]:
                wanted.update(type_names(p["type"]))
            wanted.update(type_names(o["response"]))

        out, todo = {}, sorted(wanted - self.model_names)
        while todo:
            n = todo.pop(0)
            if n in out or n in self.model_names:
                continue
            entry = self.dto_entry(n)
            if entry is None:
                continue
            out[n] = entry
            nested = {t for f in entry["fields"] for t in type_names(f["type"])} - self.model_names
            todo += sorted(nested - set(out) - set(todo))
        return dict(sorted(out.items()))

    def dto_entry(self, n: str) -> dict | None:
        cands = sorted(self.sc.by_name.get(n, set()))
        # Only include types declared under QuizMate.Contracts
        contract_cands = []
        for c in cands:
            ds = self.sc.classes.get(c, []) + self.sc.records.get(c, [])
            if any("QuizMate.Contracts/" in d["file"] for d in ds):
                contract_cands.append(c)
        if not contract_cands:
            return None

        full = contract_cands[0]
        class_decls = self.sc.classes.get(full, [])
        rec_decls = self.sc.records.get(full, [])
        files = sorted({d["file"] for d in class_decls + rec_decls})
        fields: list[dict] = []
        seen = set()
        base = None

        if class_decls:
            for p in self.props_of(full) + self.inherited_props(full):
                if p["name"] not in seen:
                    seen.add(p["name"])
                    fields.append({"name": p["name"], "type": p["type"]})
            base = (self.raw_bases(full) or [None])[0]
        if rec_decls:
            for d in rec_decls:
                for f in self.record_fields(d):
                    if f["name"] not in seen:
                        seen.add(f["name"])
                        fields.append(f)
            if not base and rec_decls[0]["bases"]:
                base = rec_decls[0]["bases"][0]

        entry: dict = {"file": files[0], "fields": fields}
        if base:
            entry["base"] = base
        if len(files) > 1:
            entry["files"] = files
        return entry


# ----------------------------------------------------------------------------- generators

def gen_references() -> dict:
    refs = {}
    for p in sorted(BACKEND.rglob("*.csproj")):
        sp = p.as_posix()
        if "/bin/" in sp or "/obj/" in sp:
            continue
        text = read(p)
        tfm_m = re.search(r"<TargetFramework>([^<]+)</TargetFramework>", text)
        deps = []
        for m in re.finditer(r'<ProjectReference\s+Include="([^"]+)"', text):
            target = (p.parent / m.group(1).replace("\\", "/")).resolve()
            try:
                deps.append(rel(target))
            except ValueError:
                deps.append(m.group(1))
        refs[rel(p)] = {
            "target_framework": tfm_m.group(1) if tfm_m else None,
            "references": sorted(deps),
        }
    return {"schema": "quizmate-be-kb-references/1", "projects": refs}


def gen_metrics(catalog: dict, db: dict) -> dict:
    areas: dict[str, dict] = {
        k: {
            "controllers": 0,
            "operations": 0,
            "compatibility_routes": 0,
            "commands": 0,
            "queries": 0,
            "entities": 0,
            "events": 0,
            "jobs": 0,
            "hubs": 0,
        }
        for k in AREA_KEYS
    }
    projects: dict[str, dict] = {}
    for proj_dir in sorted(BACKEND.iterdir()):
        if not proj_dir.is_dir() or not proj_dir.name.startswith("QuizMate."):
            continue
        cs_files = 0
        migrations = 0
        tests = 0
        for p in proj_dir.rglob("*.cs"):
            sp = p.as_posix()
            if "/bin/" in sp or "/obj/" in sp:
                continue
            cs_files += 1
            if "/Migrations/" in sp:
                if not p.name.endswith(".Designer.cs") and "Snapshot" not in p.name:
                    migrations += 1
                continue
            if "Tests" in proj_dir.name:
                text = read(p)
                tests += len(re.findall(r"\[(?:Fact|Theory)\b", text))
            if proj_dir.name == "QuizMate.Application":
                area = area_of(rel(p))
                if area and area in areas:
                    text = read(p)
                    areas[area]["commands"] += len(re.findall(r":\s*ICommandHandler<", text))
                    areas[area]["queries"] += len(re.findall(r":\s*IQueryHandler<", text))
        projects[proj_dir.name] = {
            "cs_files": cs_files,
            "migrations": migrations,
            "tests": tests,
        }

    ctrls = defaultdict(set)
    for o in catalog["operations"]:
        a = o["area"]
        if a not in areas:
            continue
        areas[a]["operations"] += 1
        if o.get("compatibility"):
            areas[a]["compatibility_routes"] += 1
        ctrls[a].add(o["controller"])
    for a, s in ctrls.items():
        areas[a]["controllers"] = len(s)

    for kind in ("entities", "events", "jobs", "hubs"):
        for item in db.get(kind, []):
            a = item.get("area")
            if a in areas:
                areas[a][kind] += 1

    return {"schema": "quizmate-be-kb-metrics/1", "areas": areas, "projects": projects}


def gen_index(catalog: dict, db: dict) -> dict:
    files = []
    for p in sorted(KB.rglob("*")):
        if p.is_file() and p.suffix in (".md", ".json"):
            files.append(p.relative_to(KB).as_posix())
    for gen in (CATALOG, DTOS, DB_CATALOG, METRICS, REFERENCES, INDEX):
        r = gen.relative_to(KB).as_posix()
        if r not in files:
            files.append(r)
    files.sort()

    architecture, areas, patterns = [], [], []
    for p in iter_curated():
        header, body, _ = frontmatter(read(p))
        if not header:
            continue
        entry = {
            "file": p.relative_to(KB).as_posix(),
            "headings": re.findall(r"^#{1,3}\s+(.+)$", body, re.M),
        }
        kind = header.get("kind")
        if kind == "architecture":
            entry["title"] = header.get("title")
            architecture.append(entry)
        elif kind == "area":
            entry.update(
                {
                    "area": header.get("area"),
                    "style": header.get("style"),
                    "route_prefix": header.get("route_prefix"),
                }
            )
            areas.append(entry)
        elif kind == "pattern":
            entry.update(
                {
                    "name": header.get("name"),
                    "applies_to": header.get("applies_to"),
                    "exemplar": header.get("exemplar"),
                }
            )
            patterns.append(entry)

    return {
        "schema": "quizmate-be-kb-index/1",
        "files": files,
        "operations": catalog["counts"]["operations"],
        "db": db.get("counts", {}),
        "architecture": architecture,
        "areas": areas,
        "patterns": patterns,
    }


def generate_all() -> dict[str, str]:
    sc = Scanner()
    sc.load()
    ops = sc.scan_controllers()
    catalog = {
        "schema": "quizmate-be-kb-catalog/1",
        "counts": {
            "operations": len(ops),
            "compatibility_routes": sum(1 for o in ops if o.get("compatibility")),
            "unresolved": sum(1 for o in ops if "unresolved" in o),
            "controllers": len({o["controller"] for o in ops}),
        },
        "operations": ops,
    }

    dbs = DbScanner(sc)
    ctxs, ents = dbs.entities()
    dbs.model_names = {e["name"] for e in ents}
    evs = dbs.events()
    jobs = dbs.jobs()
    hubs = dbs.hubs()
    db = {
        "schema": "quizmate-be-kb-db/1",
        "counts": {
            "contexts": len(ctxs),
            "entities": len(ents),
            "events": len(evs),
            "jobs": len(jobs),
            "hubs": len(hubs),
        },
        "contexts": ctxs,
        "entities": ents,
        "events": evs,
        "jobs": jobs,
        "hubs": hubs,
    }
    dtos = {"schema": "quizmate-be-kb-dtos/1", "types": dbs.dtos(catalog)}
    refs = gen_references()
    metrics = gen_metrics(catalog, db)
    idx = gen_index(catalog, db)

    return {
        rel(CATALOG): dump_json(catalog),
        rel(DTOS): dump_json(dtos),
        rel(DB_CATALOG): dump_json(db),
        rel(REFERENCES): dump_json(refs),
        rel(METRICS): dump_json(metrics),
        rel(INDEX): dump_json(idx),
    }


def cmd_generate(_args) -> int:
    files = generate_all()
    for r, content in files.items():
        p = ROOT / r
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
    catalog = json.loads(files[rel(CATALOG)])
    db = json.loads(files[rel(DB_CATALOG)])["counts"]
    print(
        f"catalog: {catalog['counts']['operations']} operations "
        f"({catalog['counts']['compatibility_routes']} compatibility) in "
        f"{catalog['counts']['controllers']} controllers, "
        f"{catalog['counts']['unresolved']} unresolved routes"
    )
    print(
        f"db: {db['entities']} entities in {db['contexts']} contexts, "
        f"{db['events']} events, {db['jobs']} jobs, {db['hubs']} hubs"
    )
    print(f"wrote {len(files)} generated files")
    return 0


# ----------------------------------------------------------------------------- check

def backtick_paths(body: str) -> list[str]:
    out = []
    for tok in re.findall(r"`([^`\n]+)`", body):
        t = tok.strip().rstrip(".,;:")
        if t.startswith(PATH_PREFIXES) and "/" in t and not any(c in t for c in "*{<>…|"):
            t = t.split("#")[0]
            if not (ROOT / t).exists() and " " in t:
                t = t.split(" ")[0]
            out.append(t)
    return out


def check_ref(ref: str) -> bool:
    ref = ref.strip()
    if ref.endswith(".md"):
        ref = ref[:-3]
    return (KB / f"{ref}.md").exists()


METRICS_SOFT = ("tests", "cs_files")


def metrics_counts_only(old: str, new: str) -> bool:
    def hard(text: str):
        try:
            d = json.loads(text)
        except ValueError:
            return None
        for proj in (d.get("projects") or {}).values():
            if isinstance(proj, dict):
                for k in METRICS_SOFT:
                    proj.pop(k, None)
        return d

    a = hard(old)
    return a is not None and a == hard(new)


def cmd_check(_args) -> int:
    problems, warnings = [], []
    fresh = generate_all()
    for r, content in fresh.items():
        p = ROOT / r
        if not p.exists():
            problems.append(f"{r}: missing (run python3 tools/kb.py generate)")
        elif read(p) != content:
            if r == rel(METRICS) and metrics_counts_only(read(p), content):
                warnings.append(f"{r}: only test or .cs file counts differ (run generate before commit)")
            else:
                problems.append(f"{r}: stale (run python3 tools/kb.py generate)")

    catalog = json.loads(fresh[rel(CATALOG)])
    if catalog["counts"]["unresolved"] > 0:
        for o in catalog["operations"]:
            if "unresolved" in o:
                problems.append(f"unresolved route: {o['verb']} {o['route']} ({o['file']})")

    op_ids = {o["operationId"] for o in catalog["operations"]}
    routes = [o["route"] for o in catalog["operations"]]

    if OVERLAY.exists():
        ov = json.loads(read(OVERLAY))
        for oid in ov.get("operations", {}):
            if oid not in op_ids:
                problems.append(f"kb/api/overlay.json: operation '{oid}' is not in catalog")
        for pref in ov.get("prefixes", {}):
            if not any(r.startswith(pref.strip("/")) for r in routes):
                problems.append(f"kb/api/overlay.json: prefix '{pref}' matches no catalog route")

    digest = KB / "digest.md"
    if not digest.exists():
        problems.append("kb/digest.md: missing")
    else:
        dtext = read(digest)
        words = len(dtext.split())
        if words > WORD_LIMITS["digest"]:
            warnings.append(f"kb/digest.md: {words} words (limit {WORD_LIMITS['digest']})")
        for path in backtick_paths(dtext):
            if not (ROOT / path).exists():
                problems.append(f"kb/digest.md: path does not exist: {path}")

    seen_areas = set()
    for p in iter_curated():
        r = rel(p)
        header, body, err = frontmatter(read(p))
        if err:
            problems.append(f"{r}: {err}")
            continue
        kind = header.get("kind")
        if kind not in REQUIRED_FRONTMATTER:
            problems.append(f"{r}: unknown kind '{kind}'")
            continue
        for k in REQUIRED_FRONTMATTER[kind]:
            if k not in header:
                problems.append(f"{r}: header missing '{k}'")
        expected_dir = {"architecture": "architecture", "area": "areas", "pattern": "patterns"}[kind]
        if p.parent.name != expected_dir:
            problems.append(f"{r}: kind '{kind}' belongs in kb/{expected_dir}/")
        if kind == "pattern" and header.get("name") != p.stem:
            problems.append(f"{r}: name '{header.get('name')}' differs from file name")
        if kind == "area":
            if header.get("area") != p.stem:
                problems.append(f"{r}: area '{header.get('area')}' differs from file name")
            seen_areas.add(p.stem)

        words = len(body.split())
        limit = WORD_LIMITS[kind]
        if words > limit * 1.5:
            problems.append(f"{r}: {words} words, over hard limit ({int(limit * 1.5)})")
        elif words > limit:
            warnings.append(f"{r}: {words} words (limit {limit})")

        field_paths = []
        for key in ("exemplar", "test_project"):
            v = header.get(key)
            if isinstance(v, str):
                field_paths.append(v)
            elif isinstance(v, list):
                field_paths.extend(x for x in v if isinstance(x, str))
        for path in field_paths:
            if path in ("none", "", None):
                continue
            if not (ROOT / path).exists():
                problems.append(f"{r}: header path does not exist: {path}")
        for path in backtick_paths(body):
            if not (ROOT / path).exists():
                problems.append(f"{r}: path does not exist: {path}")

        refs = []
        if isinstance(header.get("related"), list):
            refs.extend(header["related"])
        if header.get("architecture"):
            refs.append(header["architecture"])
        for ref in refs:
            if not isinstance(ref, str) or not check_ref(ref):
                problems.append(f"{r}: link does not resolve: {ref}")

        for m in re.finditer(r"\]\(([^)]+)\)", body):
            target = m.group(1).split("#")[0]
            if not target or target.startswith(("http://", "https://", "mailto:")):
                continue
            cand = (p.parent / target).resolve()
            cand2 = (ROOT / target).resolve()
            if not cand.exists() and not cand2.exists():
                problems.append(f"{r}: markdown link does not resolve: {target}")

    for key in AREA_KEYS:
        if key not in seen_areas:
            warnings.append(f"kb/areas/{key}.md: missing")

    for w in warnings:
        print(f"warning: {w}")
    for pr in problems:
        print(f"error: {pr}")
    db = json.loads(fresh[rel(DB_CATALOG)])["counts"]
    print(
        f"{len(problems)} errors, {len(warnings)} warnings; "
        f"catalog {catalog['counts']['operations']} operations, {catalog['counts']['unresolved']} unresolved; "
        f"db {db['entities']} entities, {db['events']} events, {db['jobs']} jobs, {db['hubs']} hubs"
    )
    return 1 if problems else 0


# ----------------------------------------------------------------------------- retrieval commands

def load_json_file(path: Path) -> dict | None:
    return json.loads(read(path)) if path.exists() else None


def fmt_op(o: dict, full: bool = False) -> str:
    compat = " [compat]" if o.get("compatibility") else ""
    auth = "anon" if o["auth"]["anonymous"] else (",".join(o["auth"]["roles"]) or "auth")
    line = f"{o['operationId']}  {o['verb']} /{o['route']}  [{auth}]{compat}  -> {o['response']}"
    if not full:
        return line
    params = ", ".join(f"{p['source']}:{p['type']} {p['name']}" for p in o["params"]) or "—"
    return (
        f"{line}\n"
        f"  area:       {o['area']}\n"
        f"  controller: {o['controller']}.{o['action']}\n"
        f"  file:       {o['file']}\n"
        f"  params:     {params}\n"
        f"  style:      {o['style']}"
    )


def fmt_entity(e: dict, full: bool = False) -> str:
    line = f"entities/{e['name']}  table={e['table']}  area={e['area']}  file={e['file']}"
    if not full:
        return line
    cols = ", ".join(f"{c['name']}:{c['type']}" for c in e["columns"]) or "—"
    navs = ", ".join(f"{n['name']}:{'[]' if n['many'] else ''}{n['type']}" for n in e["navigations"]) or "—"
    idxs = ", ".join(i.get("name", "?") for i in e["indexes"]) or "—"
    return (
        f"{line}\n"
        f"  base:     {e['base']}\n"
        f"  config:   {e['config'] or '—'}\n"
        f"  key:      {e['key']}\n"
        f"  columns:  {cols}\n"
        f"  navs:     {navs}\n"
        f"  indexes:  {idxs}"
    )


def fmt_event(ev: dict, full: bool = False) -> str:
    line = f"events/{ev['name']}  area={ev['area']}  handlers={len(ev['handlers'])}  file={ev['file']}"
    if not full:
        return line
    fields = ", ".join(f"{f['name']}:{f['type']}" for f in ev["fields"]) or "—"
    hs = ", ".join(f"{h['class']} ({h['file']})" for h in ev["handlers"]) or "—"
    return f"{line}\n  fields:   {fields}\n  handlers: {hs}"


def fmt_job(j: dict, full: bool = False) -> str:
    rec = f"  recurring={','.join(j['recurring'])}" if j.get("recurring") else ""
    line = f"jobs/{j['name']}  area={j['area']}{rec}  file={j['file']}"
    if not full:
        return line
    return f"{line}\n  base: {j['base']}"


def fmt_hub(h: dict, full: bool = False) -> str:
    line = f"hubs/{h['name']}  route={h['route']}  file={h['file']}"
    if not full:
        return line
    return f"{line}\n  auth:    {h['auth']}\n  methods: {', '.join(h['methods'])}"


def fmt_dto(name: str, d: dict, full: bool = False) -> str:
    line = f"dtos/{name}  fields={len(d['fields'])}  file={d['file']}"
    if not full:
        return line
    fields = ", ".join(f"{f['name']}:{f['type']}" for f in d["fields"]) or "—"
    return f"{line}\n  base:   {d.get('base') or '—'}\n  fields: {fields}"


def find_page(ident: str) -> Path | None:
    ident = ident.strip()
    if ident.endswith(".md"):
        ident = ident[:-3]
    if "/" in ident:
        p = KB / f"{ident}.md"
        return p if p.exists() else None
    cands = [p for p in iter_curated() if p.stem == ident]
    return cands[0] if len(cands) == 1 else None


def cmd_search(args) -> int:
    words = [w.lower() for w in args.words]
    kind = args.kind
    cat = load_json_file(CATALOG) or {"operations": []}
    db = load_json_file(DB_CATALOG) or {}
    dtos = (load_json_file(DTOS) or {}).get("types", {})
    hits = 0

    def want(k: str) -> bool:
        return kind in (None, k)

    def section(items, hay_of, fmt, label):
        nonlocal hits
        n = 0
        for it in items:
            if all(w in hay_of(it).lower() for w in words):
                print(fmt(it))
                hits += 1
                n += 1
                if n >= args.limit:
                    print(f"… more {label}; narrow the search or raise --limit")
                    break

    if want("ops"):
        section(
            cat["operations"],
            lambda o: " ".join(
                [o["operationId"], o["route"], o["controller"], o["action"], o["response"], o["area"]]
                + [p["type"] for p in o["params"]]
            ),
            fmt_op,
            "operations",
        )
    if want("entities"):
        section(
            db.get("entities", []),
            lambda e: " ".join([e["name"], e["table"], e["area"], e["file"] or ""] + [c["name"] for c in e["columns"]]),
            fmt_entity,
            "entities",
        )
    if want("events"):
        section(
            db.get("events", []),
            lambda ev: " ".join([ev["name"], ev["area"]] + [h["class"] for h in ev["handlers"]]),
            fmt_event,
            "events",
        )
    if want("jobs"):
        section(
            db.get("jobs", []),
            lambda j: " ".join([j["name"], j["area"], j["file"] or ""]),
            fmt_job,
            "jobs",
        )
    if want("hubs"):
        section(
            db.get("hubs", []),
            lambda h: " ".join([h["name"], h["route"] or "", h["file"] or ""]),
            fmt_hub,
            "hubs",
        )
    if want("dtos"):
        section(
            sorted(dtos.items()),
            lambda kv: " ".join([kv[0], kv[1]["file"]] + [f["name"] for f in kv[1]["fields"]]),
            lambda kv: fmt_dto(kv[0], kv[1]),
            "dtos",
        )
    if want("pages"):
        for p in list(iter_curated()) + ([KB / "digest.md"] if (KB / "digest.md").exists() else []):
            text = read(p)
            if all(w in text.lower() for w in words):
                header, body, _ = frontmatter(text)
                title = (header or {}).get("title") or (header or {}).get("name") or (header or {}).get("area") or p.stem
                lines = [ln.strip() for ln in body.splitlines() if ln.strip() and all(w in ln.lower() for w in words)]
                print(f"{rel(p)}  [{(header or {}).get('kind', 'digest')}] {title}")
                for ln in lines[:3]:
                    print(f"    {ln[:160]}")
                hits += 1
    if hits == 0:
        print("no match")
    return 0


def cmd_show(args) -> int:
    ident = args.id
    cat = load_json_file(CATALOG) or {"operations": []}
    ops = [o for o in cat["operations"] if o["operationId"].lower() == ident.lower()]
    if ops:
        for o in ops:
            print(fmt_op(o, full=True))
        if OVERLAY.exists():
            ov = json.loads(read(OVERLAY)).get("operations", {}).get(ops[0]["operationId"])
            if ov:
                print(f"  overlay:    {json.dumps(ov, ensure_ascii=False)}")
        return 0
    page = find_page(ident)
    if page:
        print(read(page))
        return 0

    kind, _, name = ident.partition("/") if "/" in ident else (None, None, ident)
    db = load_json_file(DB_CATALOG) or {}
    dtos = (load_json_file(DTOS) or {}).get("types", {})
    pools = [
        ("entities", db.get("entities", []), fmt_entity),
        ("events", db.get("events", []), fmt_event),
        ("jobs", db.get("jobs", []), fmt_job),
        ("hubs", db.get("hubs", []), fmt_hub),
    ]
    shown = 0
    for k, items, fmt in pools:
        if kind not in (None, k):
            continue
        for it in items:
            if it["name"].lower() == name.lower():
                print(fmt(it, full=True))
                shown += 1
    if kind in (None, "dtos"):
        for n, d in dtos.items():
            if n.lower() == name.lower():
                print(fmt_dto(n, d, full=True))
                shown += 1
    if shown:
        return 0
    print(f"no operation, page, entity, event, job, hub or DTO named '{ident}'")
    return 1


def template_matches(template: str, route: str) -> bool:
    t = re.sub(r"\{\*?\w+(?::[^}]*)?\}", r"[^/]+", template.strip("/"))
    return re.fullmatch(t, route.strip("/")) is not None or template.strip("/") == route.strip("/")


def cmd_resolve(args) -> int:
    cat = load_json_file(CATALOG) or {"operations": []}
    verb = args.verb.upper()
    route = args.route.strip().lstrip("/")
    hits = [o for o in cat["operations"] if (verb == "ANY" or o["verb"] == verb) and template_matches(o["route"], route)]
    if not hits:
        hits = [o for o in cat["operations"] if (verb == "ANY" or o["verb"] == verb) and route.lower() in o["route"].lower()]
        if hits:
            print("no exact match; routes containing text:")
    for o in hits[:20]:
        print(fmt_op(o, full=True))
    if not hits:
        print("no match")
        return 1
    return 0


def cmd_area(args) -> int:
    key = args.key
    page = KB / "areas" / f"{key}.md"
    if not page.exists():
        print(f"no page kb/areas/{key}.md")
        return 1
    header, body, _ = frontmatter(read(page))
    for k, v in (header or {}).items():
        print(f"{k}: {v}")
    metrics = load_json_file(METRICS)
    if metrics:
        m = (metrics.get("areas") or {}).get(key)
        if m:
            print("metrics: " + ", ".join(f"{k}={v}" for k, v in m.items()))
    cat = load_json_file(CATALOG) or {"operations": []}
    ctrls = Counter(o["controller"] for o in cat["operations"] if o["area"] == key)
    if ctrls:
        print("controllers: " + ", ".join(f"{c} ({n})" for c, n in sorted(ctrls.items())))
    db = load_json_file(DB_CATALOG) or {}
    ents = [e["name"] for e in db.get("entities", []) if e["area"] == key]
    if ents:
        print("entities: " + ", ".join(ents))
    for kind in ("events", "jobs", "hubs"):
        names = [x["name"] for x in db.get(kind, []) if x["area"] == key]
        if names:
            print(f"{kind}: " + ", ".join(names))
    print()
    print(body.strip())
    return 0


def cmd_exemplar(args) -> int:
    page = find_page(args.pattern if "/" in args.pattern else f"patterns/{args.pattern}")
    if not page:
        print(f"no pattern card named '{args.pattern}'")
        return 1
    header, _, _ = frontmatter(read(page))
    ex = header.get("exemplar") if header else None
    ex_list = [ex] if isinstance(ex, str) else (ex or [])
    for path in ex_list:
        p = ROOT / path
        if not p.exists():
            print(f"missing: {path}")
            continue
        lines = read(p).splitlines()
        print(f"===== {path} ({len(lines)} lines) =====")
        print("\n".join(lines[: args.lines]))
        if len(lines) > args.lines:
            print(f"… {len(lines) - args.lines} more lines; open the file for the rest")
    return 0


def build_parser() -> argparse.ArgumentParser:
    ap = argparse.ArgumentParser(description="QuizMate backend knowledge base CLI")
    sub = ap.add_subparsers(dest="cmd", required=True)

    sub.add_parser("generate", help="Regenerate KB catalogs, metrics, references, and index")
    sub.add_parser("check", help="Validate KB freshness, frontmatter, paths, links, and overlay")

    sp_search = sub.add_parser("search", help="Search operations, entities, events, jobs, hubs, DTOs, and pages")
    sp_search.add_argument("words", nargs="+")
    sp_search.add_argument("--kind", choices=["ops", "entities", "events", "jobs", "hubs", "dtos", "pages"])
    sp_search.add_argument("--limit", type=int, default=25)

    sp_show = sub.add_parser("show", help="Show an operation, entity, event, job, hub, DTO, or KB page")
    sp_show.add_argument("id")

    sp_res = sub.add_parser("resolve", help="Resolve an HTTP verb + route against api/catalog.json")
    sp_res.add_argument("verb")
    sp_res.add_argument("route")

    sp_area = sub.add_parser("area", help="Show summary and page for a backend area")
    sp_area.add_argument("key")

    sp_ex = sub.add_parser("exemplar", help="Print exemplar files for a pattern card")
    sp_ex.add_argument("pattern")
    sp_ex.add_argument("--lines", type=int, default=200)

    return ap


def main(argv: list[str] | None = None) -> int:
    ap = build_parser()
    args = ap.parse_args(argv)
    dispatch = {
        "generate": cmd_generate,
        "check": cmd_check,
        "search": cmd_search,
        "show": cmd_show,
        "resolve": cmd_resolve,
        "area": cmd_area,
        "exemplar": cmd_exemplar,
    }
    return dispatch[args.cmd](args)


if __name__ == "__main__":
    sys.exit(main())
