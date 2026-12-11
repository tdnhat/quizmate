"""QuizMate frontend knowledge base: generated facts about `frontend/src`.

Imported by `tools/kb.py`; not run on its own. Generates, under `kb/frontend/`:

  components.json   every exported component, hook, context and provider, with its importers (dead code has none)
  routes.json       the composed React Router table: path -> element -> file, layouts and auth gate around it
  api/usage.json    every HTTP call site joined to a backend operationId from kb/api/catalog.json, the operations
                    no frontend code calls, and the realtime message codes each file handles
  areas.json        metrics per frontend area (files, lines, hooks, Query use, raw palette classes, dead exports)

The scanner is regex-based and tuned to this codebase's style (axios `api` instance, React Router `<Route>` JSX,
`@/` alias). When it cannot resolve something it says so in the output instead of guessing.
"""
from __future__ import annotations

from collections import defaultdict
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
FRONTEND = ROOT / "frontend"
SRC = FRONTEND / "src"
KB_FE = ROOT / "kb" / "frontend"
COMPONENTS = KB_FE / "components.json"
COMPONENT_OVERLAY = KB_FE / "overlay.json"
ROUTES = KB_FE / "routes.json"
API_USAGE = KB_FE / "api" / "usage.json"
AREAS = KB_FE / "areas.json"
GENERATED = (COMPONENTS, ROUTES, API_USAGE, AREAS)

ENTRY_FILES = {"main.tsx", "vite-env.d.ts"}
ROUTER_ROOT = "App.tsx"
EXTS = (".ts", ".tsx")

# Area of a file under frontend/src: the first matching prefix wins, so specific prefixes come first.
# Keys follow the glossary and, where one exists, the backend area of the same name.
AREA_PREFIXES: list[tuple[str, str]] = [
    ("features/quizzes/components/quiz-form/", "quiz-studio"),
    ("features/quizzes/components/quiz-studio/", "quiz-studio"),
    ("features/quizzes/contexts/QuizFormContext", "quiz-studio"),
    ("features/quizzes/schemas/", "quiz-studio"),
    ("features/quizzes/services/quizPublisher", "quiz-studio"),
    ("features/quizzes/hooks/useQuizForm", "quiz-studio"),
    ("features/quizzes/hooks/useSaveQuizMutation", "quiz-studio"),
    ("pages/home/quizzes/CreateQuizPage", "quiz-studio"),
    ("pages/home/quizzes/EditQuizPage", "quiz-studio"),
    ("components/shared/components/Navbar/CreateQuizForm", "quiz-studio"),
    ("features/quizzes/api/sessionApi", "quiz-sessions"),
    ("features/quizzes/components/join/", "quiz-sessions"),
    ("features/quizzes/components/participant/", "quiz-sessions"),
    ("features/quizzes/components/quiz-session/", "quiz-sessions"),
    ("features/quizzes/contexts/HostQuizContext", "quiz-sessions"),
    ("features/quizzes/contexts/participant/", "quiz-sessions"),
    ("features/quizzes/hooks/core/", "quiz-sessions"),
    ("features/quizzes/hooks/deprecated/", "quiz-sessions"),
    ("features/quizzes/hooks/host/", "quiz-sessions"),
    ("features/quizzes/hooks/participant/", "quiz-sessions"),
    ("features/quizzes/hooks/session/", "quiz-sessions"),
    ("features/quizzes/types/", "quiz-sessions"),
    ("features/quizzes/utils/guestSessionStorage", "quiz-sessions"),
    ("services/signalr/hubs/quizSessionHub", "quiz-sessions"),
    ("pages/home/quizzes/HostQuizPage", "quiz-sessions"),
    ("pages/home/quizzes/JoinQuizPage", "quiz-sessions"),
    ("pages/home/quizzes/ParticipateQuizPage", "quiz-sessions"),
    ("pages/home/quizzes/QuizSessionReportPage", "quiz-sessions"),
    ("components/shared/components/Navbar/QuizCodeEntry", "quiz-sessions"),
    ("components/shared/components/Navbar/NavbarJoinCode", "quiz-sessions"),
    ("features/quizzes/", "quizzes"),
    ("pages/home/quizzes/", "quizzes"),
    ("api/quiz.ts", "quizzes"),
    ("api/leaderboard.ts", "quizzes"),
    ("api/result.ts", "quizzes"),
    ("types/quiz.ts", "quizzes"),
    ("services/quizPublisher", "quiz-studio"),
    ("features/auth/", "auth"),
    ("pages/auth/", "auth"),
    ("api/user.ts", "auth"),
    ("types/user.ts", "auth"),
    ("components/auth/", "app-shell"),
    ("features/settings/", "settings"),
    ("pages/home/SettingsPage", "settings"),
    ("features/categories/", "categories"),
    ("features/filters/", "categories"),
    ("pages/home/categories/", "categories"),
    ("pages/admin/CategoryManagementPage", "categories"),
    ("api/category.ts", "categories"),
    ("types/category.ts", "categories"),
    ("features/library/", "library"),
    ("pages/home/LibraryPage", "library"),
    ("features/discover/", "discover"),
    ("pages/home/HomePage", "discover"),
    ("features/landing/", "landing"),
    ("pages/LandingPage", "landing"),
    ("types/testimonials", "landing"),
    ("App.tsx", "app-shell"),
    ("main.tsx", "app-shell"),
    ("layouts/", "app-shell"),
    ("pages/NotFoundPage", "app-shell"),
    ("components/shared/components/Navbar/", "app-shell"),
    ("components/shared/components/sidebar/", "app-shell"),
    ("components/ui/", "shared"),
    ("components/shared/", "shared"),
    ("api/", "shared"),
    ("services/", "shared"),
    ("hooks/", "shared"),
    ("lib/", "shared"),
    ("utils/", "shared"),
    ("types/", "shared"),
    ("style.css", "shared"),
    ("vite-env.d.ts", "shared"),
]
AREA_KEYS = (
    "app-shell",
    "shared",
    "auth",
    "settings",
    "landing",
    "discover",
    "categories",
    "library",
    "quizzes",
    "quiz-studio",
    "quiz-sessions",
)

# Functions that take a URL and call `api.<verb>` with it; their call sites count as HTTP call sites.
HTTP_WRAPPERS = {"postLive": "POST"}

IMPORT_RE = re.compile(
    r"""^\s*(?:import|export)\s+(type\s+)?([\s\S]*?)\s*from\s*["']([^"']+)["'];?""", re.M
)
SIDE_IMPORT_RE = re.compile(r"""^\s*import\s+["']([^"']+)["'];?""", re.M)
DYN_IMPORT_RE = re.compile(r"""\bimport\(\s*["']([^"']+)["']\s*\)""")
EXPORT_DECL_RE = re.compile(
    r"^\s*export\s+(default\s+)?(?:async\s+)?(function|const|let|class|enum|interface|type|abstract\s+class)\s+(\w+)",
    re.M,
)
EXPORT_LIST_RE = re.compile(r"^\s*export\s+(type\s+)?\{([^}]*)\}\s*(?:from\s*[\"']([^\"']+)[\"'])?", re.M)
EXPORT_STAR_RE = re.compile(r"""^\s*export\s+\*\s+from\s*["']([^"']+)["']""", re.M)
EXPORT_DEFAULT_ID_RE = re.compile(r"^\s*export\s+default\s+(?:memo\()?(\w+)\)?\s*;?\s*$", re.M)
EXPORT_DEFAULT_ANON_RE = re.compile(r"^\s*export\s+default\s+(?:async\s+)?(?:function\s*\(|\(|class\s*\{)", re.M)
HTTP_RE = re.compile(r"\b(api|axios)\.(get|post|put|patch|delete)\s*(<)?")
WRAPPER_RE = re.compile(r"\b(" + "|".join(map(re.escape, HTTP_WRAPPERS)) + r")\s*(<)?")
ROUTE_TAG_RE = re.compile(r"<(/?)Route\b")
PALETTE_RE = re.compile(
    r"\b(?:[a-z]+:)*(?:bg|text|border|ring|from|via|to|fill|stroke|outline|divide|shadow|placeholder|decoration|accent|caret)-"
    r"(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b"
)
HEX_CLASS_RE = re.compile(r"\b[a-z-]+-\[#[0-9a-fA-F]{3,8}\]")
FUNC_NAME_RE = re.compile(
    r"(?:const|let)\s+(\w+)\s*(?::[^=\n]+)?=\s*(?:async\b|\(|<|function\b|use\w*\()|\bfunction\s+(\w+)|^\s*(\w+)\s*:\s*async\b",
    re.M,
)


def rel_src(p: Path) -> str:
    return p.relative_to(SRC).as_posix()


def rel_root(p: Path) -> str:
    return p.relative_to(ROOT).as_posix()


def read(p: Path) -> str:
    return p.read_text(encoding="utf-8-sig")


def dump_json(obj) -> str:
    return json.dumps(obj, indent=2, ensure_ascii=False) + "\n"


def area_of(src_rel: str) -> str:
    for prefix, key in AREA_PREFIXES:
        if src_rel.startswith(prefix):
            return key
    return "shared"


def layer_of(src_rel: str) -> str:
    top = src_rel.split("/", 1)[0]
    if src_rel.startswith("components/ui/"):
        return "ui"
    if src_rel.startswith("components/shared/"):
        return "shared-components"
    if top in ("features", "pages", "layouts", "api", "services", "hooks", "lib", "utils", "types", "components"):
        return top
    return "app"


def line_of(text: str, pos: int) -> int:
    return text.count("\n", 0, pos) + 1


def strip_comments(text: str) -> str:
    """Blank out comments, keeping offsets and line numbers."""
    out = []
    i, n = 0, len(text)
    while i < n:
        c = text[i]
        if c in "\"'`":
            j = i + 1
            while j < n and text[j] != c:
                j += 2 if text[j] == "\\" else 1
            out.append(text[i : j + 1])
            i = j + 1
        elif text.startswith("//", i):
            j = text.find("\n", i)
            j = n if j < 0 else j
            out.append(" " * (j - i))
            i = j
        elif text.startswith("/*", i):
            j = text.find("*/", i + 2)
            j = n if j < 0 else j + 2
            out.append(re.sub(r"[^\n]", " ", text[i:j]))
            i = j
        else:
            out.append(c)
            i += 1
    return "".join(out)


class Module:
    def __init__(self, path: Path):
        self.path = path
        self.rel = rel_src(path)
        self.raw = read(path)
        self.text = strip_comments(self.raw)
        self.lines = self.raw.count("\n") + (0 if self.raw.endswith("\n") or not self.raw else 1)
        self.exports: dict[str, dict] = {}  # name -> {line, decl}
        self.types: set[str] = set()  # exported interfaces and type aliases
        self.default: str | None = None
        self.reexports: list[tuple[str, str, str]] = []  # (exported name, source spec, original name)
        self.star: list[str] = []
        self.imports: list[tuple[str, set[str], bool, bool]] = []  # (spec, names, default, namespace)


def scan_modules() -> dict[str, Module]:
    mods = {}
    for p in sorted(SRC.rglob("*")):
        if p.is_file() and p.suffix in EXTS:
            m = Module(p)
            mods[m.rel] = m
    for m in mods.values():
        parse_module(m)
    return mods


def parse_module(m: Module) -> None:
    t = m.text
    for mt in EXPORT_DECL_RE.finditer(t):
        is_default, decl, name = mt.group(1), mt.group(2), mt.group(3)
        if decl in ("interface", "type"):
            m.types.add(name)
            continue
        m.exports[name] = {"line": line_of(t, mt.start(3)), "decl": decl.split()[-1]}
        if is_default:
            m.default = name
    for mt in EXPORT_LIST_RE.finditer(t):
        is_type, body, src = mt.group(1), mt.group(2), mt.group(3)
        for part in body.split(","):
            part = part.strip()
            if not part:
                continue
            if is_type or part.startswith("type "):
                m.types.add(part.removeprefix("type ").split(" as ")[-1].strip())
                continue
            orig, _, alias = part.partition(" as ")
            orig, alias = orig.strip(), (alias.strip() or orig.strip())
            if src:
                m.reexports.append((alias, src, orig))
            elif alias == "default":
                m.default = orig
                m.exports.setdefault(orig, {"line": line_of(t, mt.start(2)), "decl": "local"})
            else:
                m.exports.setdefault(alias, {"line": line_of(t, mt.start(2)), "decl": "local"})
    for mt in EXPORT_STAR_RE.finditer(t):
        m.star.append(mt.group(1))
    for mt in EXPORT_DEFAULT_ID_RE.finditer(t):
        name = mt.group(1)
        if name not in ("function", "class", "async"):
            m.default = name
            m.exports.setdefault(name, {"line": line_of(t, mt.start(1)), "decl": "local"})
    for name, info in m.exports.items():
        if info["decl"] == "local":
            decl = re.search(rf"^\s*(?:async\s+)?(?:function|const|let|class)\s+{re.escape(name)}\b", t, re.M)
            if decl:
                info["line"] = line_of(t, decl.start() + len(decl.group(0)) - len(name))
    if m.default is None and EXPORT_DEFAULT_ANON_RE.search(t):
        m.default = "default"
        m.exports.setdefault("default", {"line": line_of(t, EXPORT_DEFAULT_ANON_RE.search(t).start()), "decl": "anonymous"})

    for mt in IMPORT_RE.finditer(t):
        head, spec = mt.group(2).strip(), mt.group(3)
        if mt.group(0).lstrip().startswith("export"):
            continue  # handled as re-export
        names: set[str] = set()
        default = namespace = False
        h = head
        if h.startswith("type "):
            continue
        brace = re.search(r"\{([^}]*)\}", h, re.S)
        if brace:
            for part in brace.group(1).split(","):
                part = part.strip()
                if not part or part.startswith("type "):
                    continue
                names.add(part.split(" as ")[0].strip())
            h = (h[: brace.start()] + h[brace.end() :]).strip().strip(",").strip()
        if h.startswith("* as"):
            namespace = True
        elif h:
            default = True
        m.imports.append((spec, names, default, namespace))
    for mt in SIDE_IMPORT_RE.finditer(t):
        m.imports.append((mt.group(1), set(), False, False))
    for mt in DYN_IMPORT_RE.finditer(t):
        m.imports.append((mt.group(1), set(), False, True))


def resolve_spec(from_rel: str, spec: str, mods: dict[str, Module]) -> str | None:
    if spec.startswith("@/"):
        base = spec[2:]
    elif spec.startswith("."):
        base = (Path(from_rel).parent / spec).as_posix()
        parts = []
        for seg in base.split("/"):
            if seg == "..":
                if parts:
                    parts.pop()
            elif seg not in (".", ""):
                parts.append(seg)
        base = "/".join(parts)
    else:
        return None
    for cand in (base, base + ".ts", base + ".tsx", base + "/index.ts", base + "/index.tsx"):
        if cand in mods:
            return cand
    return None


def origin_of(mod_rel: str, name: str, mods: dict[str, Module], depth: int = 0) -> tuple[str, str] | None:
    """Follow barrels to the module that declares `name` (or the default export when name == 'default')."""
    if depth > 8 or mod_rel not in mods:
        return None
    m = mods[mod_rel]
    if name == "default":
        return (mod_rel, m.default) if m.default else None
    if name in m.exports:
        return mod_rel, name
    if name in m.types:
        return mod_rel, "type:" + name
    for alias, spec, orig in m.reexports:
        if alias == name:
            target = resolve_spec(mod_rel, spec, mods)
            if target:
                return origin_of(target, orig, mods, depth + 1)
            return None
    for spec in m.star:
        target = resolve_spec(mod_rel, spec, mods)
        if target:
            found = origin_of(target, name, mods, depth + 1)
            if found:
                return found
    return None


def kind_of(name: str, rel: str) -> str:
    if re.match(r"^use[A-Z0-9]", name):
        return "hook"
    if name.endswith("Provider"):
        return "provider"
    if name.endswith("Context") and rel.split("/")[-2] in ("contexts", "context"):
        return "context"
    if name[:1].isupper() and rel.endswith(".tsx"):
        return "component"
    return "other"


def build_usage(mods: dict[str, Module]):
    """importers[(module, name)] = set of importing files; file_importers[module] = set of importing files."""
    importers: dict[tuple[str, str], set[str]] = defaultdict(set)
    file_importers: dict[str, set[str]] = defaultdict(set)
    unresolved: list[dict] = []
    for m in mods.values():
        for spec, names, default, namespace in m.imports:
            target = resolve_spec(m.rel, spec, mods)
            if spec.startswith(("@/", ".")) and target is None and not spec.endswith(".css"):
                unresolved.append({"file": f"frontend/src/{m.rel}", "import": spec})
                continue
            if target is None:
                continue
            file_importers[target].add(m.rel)
            wanted = set(names) | ({"default"} if default else set())
            if namespace:
                wanted |= set(mods[target].exports) | {a for a, _, _ in mods[target].reexports}
            for n in wanted:
                found = origin_of(target, n, mods)
                if found:
                    importers[found].add(m.rel)
                    file_importers[found[0]].add(m.rel)
                elif n != "default":
                    unresolved.append({"file": f"frontend/src/{m.rel}", "import": f"{n} from {spec}"})
        # A re-export is a use of the origin only when something imports it through the barrel; counted above.
        # Barrels whose re-export points nowhere are reported.
        for alias, spec, orig in m.reexports:
            target = resolve_spec(m.rel, spec, mods)
            if target is None or origin_of(target, orig, mods) is None:
                unresolved.append({"file": f"frontend/src/{m.rel}", "import": f"re-export {alias} from {spec}"})
    return importers, file_importers, unresolved


def gen_components(mods, importers, file_importers, unresolved) -> dict:
    items = []
    for m in mods.values():
        for name, info in sorted(m.exports.items(), key=lambda kv: kv[1]["line"]):
            k = kind_of(name if name != "default" else Path(m.rel).stem, m.rel)
            if k == "other":
                continue
            users = sorted(importers.get((m.rel, name), set()) - {m.rel})
            items.append(
                {
                    "name": name if name != "default" else Path(m.rel).stem,
                    "kind": k,
                    "file": f"frontend/src/{m.rel}",
                    "line": info["line"],
                    "default": m.default == name,
                    "area": area_of(m.rel),
                    "layer": layer_of(m.rel),
                    "importers": len(users),
                    "importedBy": sorted({area_of(u) for u in users}),
                }
            )
    items.sort(key=lambda x: (x["file"], x["line"]))
    unreferenced_files = sorted(
        f"frontend/src/{r}"
        for r, m in mods.items()
        if r not in ENTRY_FILES and not file_importers.get(r) and not r.endswith(".d.ts")
    )
    counts = defaultdict(int)
    for it in items:
        counts[it["kind"]] += 1
    return {
        "schema": "quizmate-fe-kb-components/1",
        "counts": {
            **{k: counts[k] for k in ("component", "hook", "context", "provider")},
            "unused": sum(1 for it in items if it["importers"] == 0 and Path(it["file"]).name not in ENTRY_FILES),
            "unreferencedFiles": len(unreferenced_files),
            "unresolvedImports": len(unresolved),
        },
        "items": items,
        "unreferencedFiles": unreferenced_files,
        "unresolvedImports": sorted(unresolved, key=lambda u: (u["file"], u["import"])),
    }


# ----------------------------------------------------------------------------- routes

def scan_tag(text: str, start: int) -> tuple[int, bool]:
    """From `<Route` at start, return (index after '>', self_closing) honouring {} nesting."""
    depth, i, n = 0, start, len(text)
    while i < n:
        c = text[i]
        if c == "{":
            depth += 1
        elif c == "}":
            depth -= 1
        elif c == ">" and depth == 0:
            return i + 1, text[i - 1] == "/"
        i += 1
    return n, True


def attr(tag: str, name: str) -> str | None:
    m = re.search(rf"\b{name}\s*=\s*(?:\"([^\"]*)\"|\{{\s*[\"'`]([^\"'`]*)[\"'`]\s*\}})", tag)
    if m:
        return m.group(1) if m.group(1) is not None else m.group(2)
    return None


def element_of(tag: str) -> str | None:
    m = re.search(r"\belement\s*=\s*\{\s*<\s*([A-Z]\w*)", tag)
    return m.group(1) if m else None


def join_path(base: str, seg: str | None) -> str:
    if seg is None:
        return base
    if seg in ("*", "/*"):
        return (base.rstrip("/") + "/*") if base != "/" else "/*"
    return "/" + "/".join(p for p in (base.strip("/"), seg.strip("/")) if p)


def imported_component_file(m: Module, name: str, mods) -> str | None:
    for spec, names, default, _ in m.imports:
        if name in names or default:
            target = resolve_spec(m.rel, spec, mods)
            if not target:
                continue
            if name in names:
                found = origin_of(target, name, mods)
                if found:
                    return found[0]
            elif default and re.search(rf"import\s+{name}\b[^;]*from\s*[\"']{re.escape(spec)}[\"']", m.text):
                return target
    return None


def parse_routes(mods, rel: str, base: str, chain: list[str], gate: str | None, out: list, seen: set) -> None:
    if rel in seen or rel not in mods:
        return
    seen = seen | {rel}
    m = mods[rel]
    t = m.text
    stack: list[tuple[str, list[str]]] = [(base, chain)]
    for mt in ROUTE_TAG_RE.finditer(t):
        if mt.group(1) == "/":
            if len(stack) > 1:
                stack.pop()
            continue
        end, self_closing = scan_tag(t, mt.start())
        tag = t[mt.start() : end]
        path_attr = attr(tag, "path")
        index = re.search(r"\bindex\b(?!\s*=\s*\{?\s*false)", tag) is not None
        el = element_of(tag)
        redirect = None
        nav = re.search(r"<Navigate\b[^>]*\bto\s*=\s*\"([^\"]*)\"", tag)
        if nav:
            redirect = nav.group(1)
        parent_path, parent_chain = stack[-1]
        full = join_path(parent_path, path_attr) if path_attr is not None else parent_path
        el_file = imported_component_file(m, el, mods) if el else None
        entry = {
            "path": full,
            "element": el,
            "file": f"frontend/src/{el_file}" if el_file else None,
            "area": area_of(el_file) if el_file else None,
            "layouts": list(parent_chain),
            "gate": gate,
            "declaredIn": f"frontend/src/{rel}",
            "line": line_of(t, mt.start()),
        }
        if index:
            entry["index"] = True
        if redirect:
            entry["redirectTo"] = redirect
        is_layout = path_attr is None and not index and not self_closing
        if is_layout:
            entry["layout"] = True
        mounts = bool(el_file and path_attr and path_attr.endswith("*") and "<Routes" in mods[el_file].text)
        if mounts:
            entry["mounts"] = f"frontend/src/{el_file}"
        out.append(entry)
        if mounts:
            parse_routes(mods, el_file, full[:-2] or "/", list(parent_chain), el, out, seen)
        if not self_closing:
            stack.append((full, parent_chain + ([el] if el and is_layout else [])))


def gen_routes(mods) -> dict:
    out: list[dict] = []
    parse_routes(mods, ROUTER_ROOT, "/", [], None, out, set())
    pages = [r for r in out if not r.get("layout") and not r.get("mounts")]
    return {
        "schema": "quizmate-fe-kb-routes/1",
        "counts": {"routes": len(pages), "gated": sum(1 for r in pages if r["gate"])},
        "routes": out,
    }


# ----------------------------------------------------------------------------- api usage

def scan_call(text: str, pos: int) -> tuple[str | None, str | None]:
    """At the '<' or '(' after `api.verb`, return (url template, raw first argument)."""
    i, n = pos, len(text)
    if i < n and text[i] == "<":
        depth = 0
        while i < n:
            if text[i] == "<":
                depth += 1
            elif text[i] == ">":
                depth -= 1
                if depth == 0:
                    i += 1
                    break
            i += 1
    while i < n and text[i].isspace():
        i += 1
    if i >= n or text[i] != "(":
        return None, None
    i += 1
    while i < n and text[i].isspace():
        i += 1
    if i < n and text[i] in "\"'`":
        q = text[i]
        j = i + 1
        while j < n and text[j] != q:
            if q == "`" and text.startswith("${", j):
                d = 0
                while j < n:
                    if text[j] == "{":
                        d += 1
                    elif text[j] == "}":
                        d -= 1
                        if d == 0:
                            break
                    j += 1
            j += 1
        return text[i + 1 : j], None
    m = re.match(r"[\w.]+", text[i:])
    return None, (m.group(0) if m else text[i : i + 20])


def normalise_url(url: str) -> list[str]:
    url = re.sub(r"\$\{[^}]*\}", "{}", url).split("?")[0]
    segs = [s for s in url.strip("/").split("/") if s]
    return ["api"] + segs


def route_matches(fe: list[str], route: str) -> int | None:
    cat = route.strip("/").split("/")
    if len(cat) != len(fe):
        return None
    score = 0
    for f, c in zip(fe, cat):
        param = c.startswith("{") and c.endswith("}")
        if f == "{}" or "{}" in f:
            if not param:
                return None
        elif param:
            if ":int" in c and not f.isdigit():
                return None
        elif f.lower() != c.lower():
            return None
        else:
            score += 1
    return score


def enclosing_function(text: str, pos: int) -> str | None:
    best = None
    for mt in FUNC_NAME_RE.finditer(text, 0, pos):
        name = mt.group(1) or mt.group(2) or mt.group(3)
        if name and name not in ("if", "for", "while", "switch", "catch", "return", "response", "result", "data"):
            best = name
    return best


def gen_api_usage(mods, catalog: dict | None, hub_codes: dict) -> dict:
    ops = (catalog or {}).get("operations", [])
    calls = []
    for m in mods.values():
        t = m.text
        sites = [(mt, HTTP_RE) for mt in HTTP_RE.finditer(t)] + [(mt, WRAPPER_RE) for mt in WRAPPER_RE.finditer(t)]
        for mt, rx in sites:
            if rx is WRAPPER_RE:
                verb = HTTP_WRAPPERS[mt.group(1)]
                # skip the wrapper's own definition (`const postLive = async <T>(`)
                if re.search(r"(const|function)\s+$", t[max(0, mt.start() - 12) : mt.start()]):
                    continue
                start = mt.end() - (1 if mt.group(2) else 0)
            else:
                verb = mt.group(2).upper()
                start = mt.end() - (1 if mt.group(3) else 0)
            url, dynamic = scan_call(t, start)
            if url is None and dynamic is None:
                continue
            entry = {
                "verb": verb,
                "url": url,
                "file": f"frontend/src/{m.rel}",
                "line": line_of(t, mt.start()),
                "function": enclosing_function(t, mt.start()),
                "area": area_of(m.rel),
            }
            if url is None:
                if rx is HTTP_RE and m.rel.endswith("sessionApi.ts") and dynamic == "url":
                    continue  # the body of an HTTP wrapper; its call sites are listed instead
                entry["dynamic"] = dynamic
                entry["operationId"] = None
            else:
                fe = normalise_url(url)
                best, best_score = None, -1
                for o in ops:
                    if o["verb"] != verb:
                        continue
                    s = route_matches(fe, o["route"])
                    if s is not None and s > best_score:
                        best, best_score = o, s
                entry["operationId"] = best["operationId"] if best else None
                if best:
                    entry["route"] = best["route"]
            calls.append(entry)
    calls.sort(key=lambda c: (c["file"], c["line"]))
    called = {c["operationId"] for c in calls if c["operationId"]}
    uncalled = sorted(
        (
            {"operationId": o["operationId"], "verb": o["verb"], "route": o["route"], "area": o["area"]}
            for o in ops
            if o["operationId"] not in called
        ),
        key=lambda o: o["operationId"],
    )
    return {
        "schema": "quizmate-fe-kb-api-usage/1",
        "counts": {
            "callSites": len(calls),
            "matched": sum(1 for c in calls if c["operationId"]),
            "unmatched": sum(1 for c in calls if not c["operationId"] and not c.get("dynamic")),
            "dynamic": sum(1 for c in calls if c.get("dynamic")),
            "operationsCalled": len(called),
            "operationsUncalled": len(uncalled),
        },
        "calls": calls,
        "uncalled": uncalled,
        "realtime": hub_codes,
    }


def gen_realtime(mods) -> dict:
    hub = mods.get("services/signalr/hubs/webSocketHub.ts")
    if not hub:
        return {}
    em = re.search(r"enum\s+MessageContentType\s*\{([^}]*)\}", hub.text)
    codes = {}
    if em:
        for name, num in re.findall(r"(\w+)\s*=\s*(\d+)", em.group(1)):
            codes[name] = int(num)
    out = {}
    for name, num in codes.items():
        files = sorted(
            f"frontend/src/{m.rel}"
            for m in mods.values()
            if m.rel != hub.rel and re.search(rf"MessageContentType\.{name}\b", m.text)
        )
        out[name] = {"code": num, "files": files}
    return {"source": "frontend/src/services/signalr/hubs/webSocketHub.ts", "codes": out}


# ----------------------------------------------------------------------------- areas

def gen_areas(mods, components: dict, api_usage: dict) -> dict:
    areas: dict[str, dict] = {k: defaultdict(int) for k in AREA_KEYS}
    paths: dict[str, set[str]] = {k: set() for k in AREA_KEYS}
    for m in mods.values():
        a = area_of(m.rel)
        d = areas.setdefault(a, defaultdict(int))
        paths.setdefault(a, set()).add(m.rel)
        t = m.text
        d["files"] += 1
        d["lines"] += m.lines
        if m.lines > 300:
            d["filesOver300"] += 1
        d["useQuery"] += len(re.findall(r"\buse(?:Query|Queries|InfiniteQuery|SuspenseQuery)\s*[<(]", t))
        d["useMutation"] += len(re.findall(r"\buseMutation\s*[<(]", t))
        d["useState"] += len(re.findall(r"\buseState\s*[<(]", t))
        d["createContext"] += len(re.findall(r"\bcreateContext\s*[<(]", t))
        d["toast"] += len(re.findall(r"\btoast(?:\.\w+)?\(", t))
        if not m.rel.startswith("components/ui/"):
            d["paletteClasses"] += len(PALETTE_RE.findall(t))
            d["hexClasses"] += len(HEX_CLASS_RE.findall(t))
        if re.search(r"[ăâđêôơưàảãạáằẳẵặắầẩẫậấèẻẽẹéềểễệếìỉĩịíòỏõọóồổỗộốờởỡợớùủũụúừửữựứỳỷỹỵý]", m.raw, re.I):
            d["filesWithVietnamese"] += 1
    for it in components["items"]:
        d = areas.setdefault(it["area"], defaultdict(int))
        d[it["kind"] + "s"] += 1
        if it["importers"] == 0:
            d["unusedExports"] += 1
    for f in components["unreferencedFiles"]:
        areas[area_of(f.removeprefix("frontend/src/"))]["unreferencedFiles"] += 1
    for c in api_usage["calls"]:
        areas[c["area"]]["httpCallSites"] += 1
    order = (
        "files lines filesOver300 components hooks contexts providers useQuery useMutation useState createContext "
        "httpCallSites toast paletteClasses hexClasses filesWithVietnamese unusedExports unreferencedFiles"
    ).split()
    out = {}
    for k in sorted(areas, key=lambda x: AREA_KEYS.index(x) if x in AREA_KEYS else 99):
        d = areas[k]
        out[k] = {
            "metrics": {key: d[key] for key in order if d.get(key)},
            "folders": sorted({"/".join(p.split("/")[:2]) if p.count("/") >= 2 else p for p in paths.get(k, ())}),
        }
    return {"schema": "quizmate-fe-kb-areas/1", "areas": out}


# ----------------------------------------------------------------------------- entry points

def generate(catalog: dict | None) -> dict[str, str]:
    """Return {path relative to repo root: content} for every generated frontend file."""
    if not SRC.exists():
        return {}
    mods = scan_modules()
    importers, file_importers, unresolved = build_usage(mods)
    components = gen_components(mods, importers, file_importers, unresolved)
    routes = gen_routes(mods)
    api_usage = gen_api_usage(mods, catalog, gen_realtime(mods))
    areas = gen_areas(mods, components, api_usage)
    return {
        rel_root(COMPONENTS): dump_json(components),
        rel_root(ROUTES): dump_json(routes),
        rel_root(API_USAGE): dump_json(api_usage),
        rel_root(AREAS): dump_json(areas),
    }


def summary(files: dict[str, str]) -> str:
    if not files:
        return "frontend: frontend/src not found, skipped"
    c = json.loads(files[rel_root(COMPONENTS)])["counts"]
    r = json.loads(files[rel_root(ROUTES)])["counts"]
    a = json.loads(files[rel_root(API_USAGE)])["counts"]
    return (
        f"frontend: {c['component']} components, {c['hook']} hooks, {c['unused']} unused exports, "
        f"{c['unreferencedFiles']} unreferenced files; {r['routes']} routes; "
        f"{a['callSites']} HTTP call sites ({a['matched']} matched, {a['unmatched']} unmatched, {a['dynamic']} dynamic), "
        f"{a['operationsUncalled']} backend operations without a caller"
    )


def load(path: Path) -> dict | None:
    return json.loads(read(path)) if path.exists() else None
