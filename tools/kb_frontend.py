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

ENTRY_FILES = {"main.tsx", "vite-env.d.ts", "test/setup.ts"}


def is_test(src_rel: str) -> bool:
    return src_rel.endswith((".test.ts", ".test.tsx")) or src_rel.startswith("test/")
ROUTER_ROOT = "app/router.tsx"
APP_ROUTES_FILE = "config/app-routes.ts"
ENDPOINTS_FILE = "config/api-endpoints.ts"
REALTIME_CODES_FILE = "shared/api/realtime/realtime-codes.ts"
EXTS = (".ts", ".tsx")

# Area of a file under frontend/src. A feature folder is its own area; the rest is app-shell or shared.
# Keys follow the glossary and, where one exists, the backend area of the same name.
FEATURE_AREAS = (
    "account",
    "family",
    "analytics",
    "arcade",
    "assignments",
    "classrooms",
    "curriculum",
    "curriculum-management",
    "discover",
    "landing",
    "leaderboards",
    "library",
    "quiz-sessions",
    "quiz-studio",
    "question-bank",
    "quizzes",
    "reviews",
)
AREA_PREFIXES: list[tuple[str, str]] = [(f"features/{k}/", k) for k in FEATURE_AREAS] + [
    ("app/", "app-shell"),
    ("layouts/", "app-shell"),
    ("main.tsx", "app-shell"),
    ("shared/", "shared"),
    ("lib/", "shared"),
    ("config/", "shared"),
    ("styles/", "shared"),
    ("test/", "shared"),
]
AREA_KEYS = ("app-shell", "shared") + FEATURE_AREAS

# Functions that take a URL and call `httpClient.<verb>` with it; their call sites count as HTTP call sites.
HTTP_WRAPPERS: dict[str, str] = {}
HTTP_CLIENTS = ("httpClient", "api", "axios")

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
HTTP_RE = re.compile(r"\b(" + "|".join(HTTP_CLIENTS) + r")\.(get|post|put|patch|delete)\s*(<)?")
WRAPPER_RE = re.compile(r"\b(" + "|".join(map(re.escape, HTTP_WRAPPERS or {"__none__": ""})) + r")\s*(<)?")
PALETTE_RE = re.compile(
    r"\b(?:[a-z]+:)*(?:bg|text|border|ring|from|via|to|fill|stroke|outline|divide|shadow|placeholder|decoration|accent|caret)-"
    r"(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b"
)
SILENT_CATCH_RE = re.compile(r"\.catch\(\s*\(\s*\w*\s*\)\s*=>\s*(?:\{\s*\}|undefined|null)\s*\)|catch\s*(?:\(\s*\w*\s*\))?\s*\{\s*\}")


def count_silent_catches(raw: str) -> int:
    """Empty catch handlers with no `//` comment on their line or the two lines above (A.8 rule 6)."""
    lines = raw.split("\n")
    count = 0
    for mt in SILENT_CATCH_RE.finditer(raw):
        n = raw.count("\n", 0, mt.start())
        if not any("//" in l for l in lines[max(0, n - 2) : n + 1]):
            count += 1
    return count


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
    parts = src_rel.split("/")
    if parts[0] == "shared" and len(parts) > 2:
        return "shared/" + parts[1]
    if parts[0] == "features" and len(parts) > 3:
        return parts[2]  # api, containers, views, hooks, models, configurations, …
    if parts[0] in ("app", "layouts", "lib", "config", "styles", "test", "shared", "features"):
        return parts[0]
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
            if not spec.startswith(("@/", ".")):
                return mod_rel, "external:" + name  # re-exported from a package
            target = resolve_spec(mod_rel, spec, mods)
            if target:
                return origin_of(target, orig, mods, depth + 1)
            return None
    for spec in m.star:
        if not spec.startswith(("@/", ".")):
            return mod_rel, "external:" + name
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
            if not spec.startswith(("@/", ".")):
                continue
            target = resolve_spec(m.rel, spec, mods)
            if target is None or origin_of(target, orig, mods) is None:
                unresolved.append({"file": f"frontend/src/{m.rel}", "import": f"re-export {alias} from {spec}"})
    return importers, file_importers, unresolved


def gen_components(mods, importers, file_importers, unresolved) -> dict:
    items = []
    for m in mods.values():
        if is_test(m.rel):
            continue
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
        if r not in ENTRY_FILES and not file_importers.get(r) and not r.endswith(".d.ts") and not is_test(r)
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


# ----------------------------------------------------------------------------- shared literal helpers

def matching(text: str, open_idx: int) -> int:
    """Index of the bracket closing the one at open_idx, skipping strings."""
    pairs = {"{": "}", "[": "]", "(": ")"}
    stack = [pairs[text[open_idx]]]
    i, n = open_idx + 1, len(text)
    while i < n and stack:
        c = text[i]
        if c in "\"'`":
            j = i + 1
            while j < n and text[j] != c:
                j += 2 if text[j] == "\\" else 1
            i = j + 1
            continue
        if c in pairs:
            stack.append(pairs[c])
        elif stack and c == stack[-1]:
            stack.pop()
        i += 1
    return i - 1


def template_to_pattern(tpl: str) -> str:
    return re.sub(r"\$\{[^}]*\}", "{}", tpl)


def parse_dictionaries(m: Module | None) -> dict[str, str]:
    """`export const NAME = { key: 'x', fn: (a) => `x/${a}` }` -> {"NAME.key": "x", "NAME.fn": "x/{}"}."""
    out: dict[str, str] = {}
    if not m:
        return out
    t = m.text
    for mt in re.finditer(r"export\s+const\s+(\w+)\s*=\s*\{", t):
        name, body_start = mt.group(1), mt.end() - 1
        body = t[body_start + 1 : matching(t, body_start)]
        for em in re.finditer(
            r"(\w+)\s*:\s*(?:(['\"])([^'\"]*)\2|\([^)]*\)\s*=>\s*(?:(['\"])([^'\"]*)\4|`([^`]*)`))", body
        ):
            key = em.group(1)
            val = em.group(3) if em.group(3) is not None else (em.group(5) if em.group(5) is not None else em.group(6))
            out[f"{name}.{key}"] = template_to_pattern(val)
    return out


# ----------------------------------------------------------------------------- routes

def lazy_targets(m: Module, mods) -> dict[str, str]:
    """`const X = lazy(() => import('spec')[.then((m) => ({ default: m.Y }))])` -> {X: file of the component}."""
    out = {}
    for mt in re.finditer(r"(?:export\s+)?const\s+(\w+)\s*=\s*lazy\(", m.text):
        call = m.text[mt.end() - 1 : matching(m.text, mt.end() - 1) + 1]
        spec = re.search(r"import\(\s*['\"]([^'\"]+)['\"]", call)
        if not spec:
            continue
        target = resolve_spec(m.rel, spec.group(1), mods)
        if not target:
            continue
        member = re.search(r"default\s*:\s*\w+\.(\w+)", call)
        if member:  # through a lazy entry: follow its own lazy() or export
            inner = lazy_targets(mods[target], mods).get(member.group(1))
            found = inner or (origin_of(target, member.group(1), mods) or (None,))[0]
            if found:
                out[mt.group(1)] = found
        else:
            out[mt.group(1)] = target
    return out


def element_file(m: Module, name: str, mods, lazies: dict[str, str]) -> str | None:
    if name in lazies:
        return lazies[name]
    for spec, names, default, _ in m.imports:
        target = resolve_spec(m.rel, spec, mods)
        if not target:
            continue
        if name in names:
            if target.endswith("/lazy.ts"):
                page = lazy_targets(mods[target], mods).get(name)
                if page:
                    return page
            found = origin_of(target, name, mods)
            if found and found[0].endswith("/lazy.ts"):
                return lazy_targets(mods[found[0]], mods).get(name, found[0])
            return found[0] if found else target
        if default and re.search(rf"import\s+{name}\b[^;]*from\s*[\"']{re.escape(spec)}[\"']", m.text):
            return target
    return None


def route_objects(text: str, arr_open: int, condition: str | None = None) -> list[tuple[int, int, str | None]]:
    """Collect literal routes and earlier named spreads, retaining the enclosing feature condition."""
    end = matching(text, arr_open)
    objs, i = [], arr_open + 1
    while i < end:
        if text[i] == "{":
            j = matching(text, i)
            objs.append((i, j, condition))
            i = j + 1
        elif text.startswith("...", i):
            spread = re.match(r"\.\.\.(\w+)", text[i:end])
            if not spread:
                i += 3
                continue
            # Only follow earlier declarations so cyclic references cannot recurse.
            decl = re.search(
                rf"\bconst\s+{spread[1]}\s*=\s*(?:([\w.]+)\s*\?\s*)?\[", text[:arr_open]
            )
            if decl:
                guard = " && ".join(filter(None, (condition, decl[1]))) or None
                objs.extend(route_objects(text, decl.end() - 1, guard))
            i += spread.end()
        elif text[i] in "\"'`":
            q = text[i]
            i += 1
            while i < end and text[i] != q:
                i += 2 if text[i] == "\\" else 1
            i += 1
        else:
            i += 1
    return objs


def walk_routes(text, objs, base, layouts, gates, m, mods, lazies, app_routes, out):
    for a, b, condition in objs:
        body = text[a + 1 : b]
        children_at = re.search(r"\bchildren\s*:\s*\[", body)
        own = body[: children_at.start()] if children_at else body
        if children_at:
            own += body[matching(body, children_at.end() - 1) + 1 :]
        path = None
        pm = re.search(r"\bpath\s*:\s*(?:(['\"])([^'\"]*)\1|(APP_ROUTES\.\w+))", own)
        if pm:
            path = pm.group(2) if pm.group(2) is not None else app_routes.get(pm.group(3), pm.group(3))
            suffix = re.match(r"""\s*\+\s*['"]([^'"]+)['"]""", own[pm.end():])
            if suffix:
                path += suffix[1]
        em = re.search(r"\belement\s*:\s*<\s*([A-Z]\w*)([^>]*)>", own)
        el, props = (em.group(1), em.group(2)) if em else (None, "")
        full = join_path(base, path) if path else base
        is_gate = bool(el and el.startswith("Require"))
        gate_label = el + (f"({re.search(r'role=\"([^\"]+)\"', props).group(1)})" if is_gate and "role=" in props else "") if is_gate else None
        if path:
            f = element_file(m, el, mods, lazies) if el else None
            inline = re.search(r"""\bComponent:\s*lazy\(\(\)\s*=>\s*import\(['"]([^'"]+)['"]""", own)
            if inline:
                f = resolve_spec(m.rel, inline[1], mods)
            out.append(
                {
                    "path": full,
                    **({"condition": condition} if condition else {}),
                    "element": el,
                    "file": f"frontend/src/{f}" if f else None,
                    "area": area_of(f) if f else None,
                    "layouts": list(layouts),
                    "gate": " > ".join(gates) or None,
                    "declaredIn": f"frontend/src/{m.rel}",
                    "line": line_of(text, a),
                }
            )
        if children_at:
            arr = a + 1 + children_at.end() - 1
            walk_routes(
                text,
                route_objects(text, arr, condition),
                full,
                layouts + ([el] if el and el.endswith("Layout") and not path else []),
                gates + ([gate_label] if gate_label else []),
                m,
                mods,
                lazies,
                app_routes,
                out,
            )


def join_path(base: str, seg: str | None) -> str:
    if seg is None:
        return base
    if seg.startswith("/") or seg == "*":
        return seg
    return "/" + "/".join(p for p in (base.strip("/"), seg.strip("/")) if p)


def gen_routes(mods) -> dict:
    out: list[dict] = []
    m = mods.get(ROUTER_ROOT)
    if m:
        app_routes = {
            k.replace("APP_ROUTES.", "APP_ROUTES."): v
            for k, v in parse_dictionaries(mods.get(APP_ROUTES_FILE)).items()
        }
        lazies = lazy_targets(m, mods)
        start = re.search(r"createBrowserRouter\(\s*\[", m.text)
        if start:
            walk_routes(m.text, route_objects(m.text, start.end() - 1), "/", [], [], m, mods, lazies, app_routes, out)
    return {
        "schema": "quizmate-fe-kb-routes/2",
        "counts": {"routes": len(out), "gated": sum(1 for r in out if r["gate"])},
        "routes": out,
    }


# ----------------------------------------------------------------------------- api usage

def first_argument(text: str, pos: int) -> str | None:
    """At the '<' or '(' after `client.verb`, return the raw first argument."""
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
        return None
    close = matching(text, i)
    inner = text[i + 1 : close]
    depth, j = 0, 0
    while j < len(inner):
        c = inner[j]
        if c in "\"'`":
            q = c
            j += 1
            while j < len(inner) and inner[j] != q:
                if q == "`" and inner.startswith("${", j):
                    j = matching(inner, j + 1)
                j += 1
        elif c in "([{":
            depth += 1
        elif c in ")]}":
            depth -= 1
        elif c == "," and depth == 0:
            break
        j += 1
    return inner[:j].strip()


def resolve_url(arg: str, endpoints: dict[str, str]) -> str | None:
    """A URL pattern for a first argument, or None when it cannot be known statically."""
    ref = re.fullmatch(r"([A-Z_]+\.\w+)(?:\(.*\))?", arg, re.S)
    if ref:
        return endpoints.get(ref.group(1))
    lit = re.fullmatch(r"(['\"])([^'\"]*)\1", arg)
    if lit:
        return lit.group(2)
    tpl = re.fullmatch(r"`(.*)`", arg, re.S)
    if tpl:
        body = tpl.group(1)

        def sub(mt):
            inner = mt.group(1).strip()
            r = re.fullmatch(r"([A-Z_]+\.\w+)(?:\(.*\))?", inner, re.S)
            return endpoints.get(r.group(1), "{}") if r else "{}"

        url = re.sub(r"\$\{([^{}]*(?:\{[^}]*\}[^{}]*)*)\}", sub, body)
        return re.sub(r"(?<=[^/{])\{\}$", "", url)  # trailing `${qs}` glued to a segment is a query string
    return None


def normalise_url(url: str) -> list[str]:
    url = url.split("?")[0]
    return ["api"] + [s for s in url.strip("/").split("/") if s]


def route_matches(fe: list[str], route: str) -> int | None:
    cat = route.strip("/").split("/")
    if len(cat) != len(fe):
        return None
    score = 0
    for f, c in zip(fe, cat):
        param = c.startswith("{") and c.endswith("}")
        if "{}" in f:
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
    endpoints = parse_dictionaries(mods.get(ENDPOINTS_FILE))
    calls = []
    for m in mods.values():
        if m.rel.endswith((".test.ts", ".test.tsx")) or m.rel.startswith("test/"):
            continue
        t = m.text
        sites = [(mt, False) for mt in HTTP_RE.finditer(t)]
        if HTTP_WRAPPERS:
            sites += [(mt, True) for mt in WRAPPER_RE.finditer(t)]
        for mt, wrapper in sites:
            if wrapper:
                verb = HTTP_WRAPPERS[mt.group(1)]
                if re.search(r"(const|function)\s+$", t[max(0, mt.start() - 12) : mt.start()]):
                    continue
                start = mt.end() - (1 if mt.group(2) else 0)
            else:
                verb = mt.group(2).upper()
                start = mt.end() - (1 if mt.group(3) else 0)
            arg = first_argument(t, start)
            if arg is None:
                continue
            url = resolve_url(arg, endpoints)
            entry = {
                "verb": verb,
                "url": url,
                "file": f"frontend/src/{m.rel}",
                "line": line_of(t, mt.start()),
                "function": enclosing_function(t, mt.start()),
                "area": area_of(m.rel),
                "operationId": None,
            }
            if url is None:
                entry["dynamic"] = arg[:80]
            else:
                fe = normalise_url(url)
                best, best_score = None, -1
                for o in ops:
                    if o["verb"] != verb:
                        continue
                    s = route_matches(fe, o["route"])
                    if s is not None and s > best_score:
                        best, best_score = o, s
                if best:
                    entry["operationId"] = best["operationId"]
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
        "schema": "quizmate-fe-kb-api-usage/2",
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
    src = mods.get(REALTIME_CODES_FILE)
    if not src:
        return {}
    em = re.search(r"enum\s+MessageContentType\s*\{([^}]*)\}", src.text)
    codes = {}
    for name, num in re.findall(r"(\w+)\s*=\s*(\d+)", em.group(1) if em else ""):
        files = sorted(
            f"frontend/src/{m.rel}"
            for m in mods.values()
            if m.rel != src.rel
            and not m.rel.endswith((".test.ts", ".test.tsx"))
            and re.search(rf"MessageContentType\.{name}\b", m.text)
        )
        codes[name] = {"code": int(num), "files": files}
    return {"source": f"frontend/src/{REALTIME_CODES_FILE}", "codes": codes}


# ----------------------------------------------------------------------------- areas

def gen_areas(mods, components: dict, api_usage: dict) -> dict:
    areas: dict[str, dict] = {k: defaultdict(int) for k in AREA_KEYS}
    paths: dict[str, set[str]] = {k: set() for k in AREA_KEYS}
    for m in mods.values():
        a = area_of(m.rel)
        d = areas.setdefault(a, defaultdict(int))
        paths.setdefault(a, set()).add(m.rel)
        t = m.text
        if is_test(m.rel):
            d["testFiles"] += 1
            continue
        d["files"] += 1
        d["silentCatches"] += count_silent_catches(m.raw)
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
        "httpCallSites toast paletteClasses hexClasses filesWithVietnamese silentCatches testFiles unusedExports unreferencedFiles"
    ).split()
    out = {}
    for k in sorted(areas, key=lambda x: AREA_KEYS.index(x) if x in AREA_KEYS else 99):
        d = areas[k]
        out[k] = {
            "metrics": {key: d[key] for key in order if d.get(key)},
            "folders": sorted({"/".join(p.split("/")[:3]) if p.startswith("features/") and p.count("/") >= 3 else "/".join(p.split("/")[:2]) if p.count("/") >= 2 else p for p in paths.get(k, ())}),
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
