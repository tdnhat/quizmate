#!/usr/bin/env python3
"""Unit tests for tools/kb.py."""
from __future__ import annotations

import contextlib
import io
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

TOOLS_DIR = Path(__file__).resolve().parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

import kb  # noqa: E402


class ContextRetrievalTests(unittest.TestCase):
    def test_digest_skips_example_headings_but_keeps_example_text(self):
        body = "# Guide\n## 1. Cache\n```md\n## Jobs\n```\n## 2. Jobs\nRun\n"
        with patch.object(kb, "read", return_value=body):
            for args, expected in [
                ([], body),
                (["--list"], "1. Cache\n2. Jobs\n"),
                (["--section", "cache"], "## 1. Cache\n```md\n## Jobs\n```\n"),
            ]:
                with contextlib.redirect_stdout(io.StringIO()) as out:
                    self.assertEqual(kb.main(["fe-digest", *args]), 0)
                self.assertEqual(out.getvalue(), expected)

    def test_digest_keeps_document_order_and_rejects_ambiguous_input(self):
        body = "# Guide\n## 1. Data and cache\nA\n### Nested\nB\n## 2. Jobs and retries\nC\n"
        with patch.object(kb, "read", return_value=body):
            out = io.StringIO()
            with contextlib.redirect_stdout(out):
                self.assertEqual(kb.main(["digest", "--section", "jobs", "--section", "1",
                                          "--section", "cache"]), 0)
            self.assertEqual(out.getvalue(), "## 1. Data and cache\nA\n### Nested\nB\n\n## 2. Jobs and retries\nC\n")
            for key in ("and", "unknown"):
                with contextlib.redirect_stderr(io.StringIO()), contextlib.redirect_stdout(io.StringIO()) as out:
                    self.assertEqual(kb.main(["fe-digest", "--section", "jobs", "--section", key]), 1)
                    self.assertEqual(out.getvalue(), "")

    def test_compact_preserves_permissions_hazards_and_unfamiliar_sections(self):
        body = "Overview\n## Layout\nIgnore\n## Permissions\nOwner\n## Hazards\nLock\n## New rule\nKeep\n"
        with contextlib.redirect_stdout(io.StringIO()) as out:
            kb.compact_area(kb.ROOT / "page.md", {"exemplar": "file.cs"}, body)
        self.assertNotIn("Ignore", out.getvalue())
        for value in ("Overview", "Owner", "Lock", "Keep", "file.cs"):
            self.assertIn(value, out.getvalue())


class FrontendRouteTests(unittest.TestCase):
    def test_conditional_routes_preserve_access_and_lazy_page(self):
        from types import SimpleNamespace

        fe = kb.kbfe
        text = """
        const pages = enabled ? [
            { element: <RequireRole role="Student" />, children: [
                { path: APP_ROUTES.game + '/classic', Component: lazy(() => import('@/game')) },
            ] },
        ] : [];
        const router = createBrowserRouter([
            { element: <FocusLayout />, children: [...pages] },
        ]);
        """
        module = SimpleNamespace(text=text, rel=fe.ROUTER_ROOT)
        out = []
        start = text.index('[', text.index('createBrowserRouter'))
        fe.walk_routes(text, fe.route_objects(text, start), '/', [], [], module,
                       {'game.tsx': None}, {}, {'APP_ROUTES.game': '/game'}, out)
        self.assertEqual(len(out), 1)
        route = out[0]
        self.assertEqual(route['path'], '/game/classic')
        self.assertEqual(route['file'], 'frontend/src/game.tsx')
        self.assertEqual(route['condition'], 'enabled')
        self.assertEqual(route['layouts'], ['FocusLayout'])
        self.assertEqual(route['gate'], 'RequireRole(Student)')


class KbScannerAndCheckTests(unittest.TestCase):
    def setUp(self):
        self._orig_paths = (
            kb.ROOT,
            kb.BACKEND,
            kb.KB,
            kb.CATALOG,
            kb.DTOS,
            kb.OVERLAY,
            kb.DB_CATALOG,
            kb.REFERENCES,
            kb.METRICS,
            kb.INDEX,
        )

    def tearDown(self):
        (
            kb.ROOT,
            kb.BACKEND,
            kb.KB,
            kb.CATALOG,
            kb.DTOS,
            kb.OVERLAY,
            kb.DB_CATALOG,
            kb.REFERENCES,
            kb.METRICS,
            kb.INDEX,
        ) = self._orig_paths

    def _point_to_temp(self, root: Path):
        # Keep both scanners in the same fixture, including generated frontend paths.
        fe = kb.kbfe
        paths = {
            name: root / value.relative_to(fe.ROOT)
            for name, value in vars(fe).items()
            if name.isupper() and isinstance(value, Path)
        }
        generated = tuple(root / path.relative_to(fe.ROOT) for path in fe.GENERATED)
        scanner = patch.multiple(fe, **paths, GENERATED=generated)
        scanner.start()
        self.addCleanup(scanner.stop)
        curated = {key: root / path.relative_to(kb.ROOT) for key, path in kb.CURATED_DIRS.items()}
        directories = patch.object(kb, "CURATED_DIRS", curated)
        directories.start()
        self.addCleanup(directories.stop)
        kb.ROOT = root
        kb.BACKEND = root / "backend"
        kb.KB = root / "kb"
        kb.CATALOG = kb.KB / "api" / "catalog.json"
        kb.DTOS = kb.KB / "api" / "dtos.json"
        kb.OVERLAY = kb.KB / "api" / "overlay.json"
        kb.DB_CATALOG = kb.KB / "db" / "catalog.json"
        kb.REFERENCES = kb.KB / "areas" / "references.json"
        kb.METRICS = kb.KB / "areas" / "metrics.json"
        kb.INDEX = kb.KB / "index" / "kb-index.json"

    def _write(self, root: Path, rel_path: str, content: str):
        p = root / rel_path
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")

    def test_check_docs_validates_skill_targets_and_real_headings(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self._point_to_temp(root)
            alias = ".agents/skills/quizmate-demo"
            self._write(root, alias, "../../skills/quizmate-demo")
            self._write(root, "skills/quizmate-demo/SKILL.md",
                        "---\nname: quizmate-demo\ndescription: Example\n---\n")
            self._write(root, "AGENTS.md", "[Demo](skills/quizmate-demo/SKILL.md)")
            self._write(root, "frontend/README.md", "[Check](../docs/verification.md#results)")
            self._write(root, "docs/workflow.md", "~~~md\n[Example](missing.md)\n~~~")
            self._write(root, "docs/verification.md", "## Results\n")
            self._write(root, "TEMP-plan.md", "Draft")
            with contextlib.redirect_stdout(io.StringIO()) as out:
                self.assertEqual(kb.main(["check-docs"]), 0, out.getvalue())
            self.assertIn("TEMP-plan.md", out.getvalue())
            self._write(root, alias, "../../skills/quizmate-other")
            self._write(root, "docs/verification.md", "```\n## Results\n```")
            with contextlib.redirect_stdout(io.StringIO()) as out:
                self.assertEqual(kb.main(["check-docs"]), 1)
            self.assertIn("incorrect discovery link", out.getvalue())
            self.assertIn("missing heading", out.getvalue())

    def test_compact_area_commands_preserve_real_hazards(self):
        for command, key in (("area", "quizzes"), ("fe-area", "quiz-studio")):
            with contextlib.redirect_stdout(io.StringIO()) as out:
                self.assertEqual(kb.main([command, key, "--compact"]), 0)
            self.assertIn("## Hazards", out.getvalue())
            self.assertNotIn("metrics:", out.getvalue())
            self.assertNotIn("## Layout", out.getvalue())

    def test_controller_scanner_primary_compat_nameof_and_roles(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self._point_to_temp(root)
            self._write(
                root,
                "backend/QuizMate.Domain/Constants/RoleNames.cs",
                'namespace QuizMate.Domain.Constants;\npublic static class RoleNames { public const string Admin = "Admin"; public const string Educator = "Teacher"; }\n',
            )
            self._write(
                root,
                "backend/QuizMate.Api/Controllers/AccountController.cs",
                """using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Domain.Constants;

namespace QuizMate.Api.Controllers;

[Route("api/auth")]
[ApiController]
[Authorize]
public sealed class AccountController : ControllerBase
{
    private readonly ICommandDispatcher _commandDispatcher;

    public AccountController(ICommandDispatcher commandDispatcher) => _commandDispatcher = commandDispatcher;

    [HttpGet("me", Name = nameof(GetMe))]
    public Task<UserResponse> GetMe(CancellationToken cancellationToken) => throw null!;

    [HttpPut("me")]
    [HttpPut("update-profile")] // Compatibility route
    [Authorize(Roles = $"{RoleNames.Educator},{RoleNames.Admin}")]
    public Task<ActionResult<int>> UpdateProfile([FromBody] UpdateProfileRequest request, CancellationToken cancellationToken) => throw null!;

    [HttpPost("register")]
    [AllowAnonymous]
    public Task<int> Register([FromBody] RegisterRequest request) => throw null!;

    [HttpDelete("admin/{id:int}")]
    [Authorize(Roles = RoleNames.Admin)]
    public Task<IActionResult> DeleteUser([FromRoute] int id) => throw null!;
}
""",
            )
            sc = kb.Scanner(kb.BACKEND)
            sc.load()
            ops = sc.scan_controllers()
            by_route = {(o["verb"], o["route"]): o for o in ops}

            self.assertEqual(len(ops), 5)
            self.assertIn(("GET", "api/auth/me"), by_route)
            self.assertEqual(by_route[("GET", "api/auth/me")]["operationId"], "Account.GetMe")
            self.assertEqual(by_route[("GET", "api/auth/me")]["routeName"], "GetMe")
            self.assertFalse(by_route[("GET", "api/auth/me")]["auth"]["anonymous"])
            self.assertEqual(by_route[("GET", "api/auth/me")]["style"], "cqrs")

            primary_put = by_route[("PUT", "api/auth/me")]
            self.assertEqual(primary_put["auth"]["roles"], ["Admin", "Teacher"])
            compat_put = by_route[("PUT", "api/auth/update-profile")]
            self.assertFalse(primary_put.get("compatibility", False))
            self.assertTrue(compat_put.get("compatibility", False))
            self.assertNotEqual(primary_put["operationId"], compat_put["operationId"])
            self.assertEqual(primary_put["response"], "int")

            self.assertTrue(by_route[("POST", "api/auth/register")]["auth"]["anonymous"])
            self.assertEqual(by_route[("DELETE", "api/auth/admin/{id:int}")]["auth"]["roles"], ["Admin"])

    def test_db_and_dto_scanner_with_multiline_and_partials(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self._point_to_temp(root)
            self._write(root, "backend/QuizMate.Domain/QuizMate.Domain.csproj", "<Project><PropertyGroup><TargetFramework>net8.0</TargetFramework></PropertyGroup></Project>\n")
            self._write(root, "backend/QuizMate.Infrastructure/QuizMate.Infrastructure.csproj", "<Project><PropertyGroup><TargetFramework>net8.0</TargetFramework></PropertyGroup></Project>\n")
            self._write(
                root,
                "backend/QuizMate.Domain/Common/Entity.cs",
                "namespace QuizMate.Domain.Common;\npublic abstract class Entity<TKey> : EntityBase { public virtual TKey Id { get; protected set; } = default!; }\npublic abstract class Entity : Entity<int> {}\n",
            )
            self._write(
                root,
                "backend/QuizMate.Domain/Quizzes/Entities/Quiz.cs",
                """namespace QuizMate.Domain.Quizzes.Entities;
public partial class Quiz : Entity
{
    protected Quiz() { }
    public string Title { get; private set; } = string.Empty;
    public int CategoryId { get; private set; }
    public virtual Category Category { get; protected set; } = null!;
}
""",
            )
            self._write(
                root,
                "backend/QuizMate.Domain/Quizzes/Entities/Quiz.Partial.cs",
                "namespace QuizMate.Domain.Quizzes.Entities;\npublic partial class Quiz { public void Rename(string title) { Title = title; } }\n",
            )
            self._write(
                root,
                "backend/QuizMate.Domain/Categories/Entities/Category.cs",
                "namespace QuizMate.Domain.Categories.Entities;\npublic class Category : Entity { public string Name { get; private set; } = string.Empty; }\n",
            )
            self._write(
                root,
                "backend/QuizMate.Infrastructure/Data/ApplicationDbContext.cs",
                """using Microsoft.EntityFrameworkCore;
namespace QuizMate.Infrastructure.Data;
public class ApplicationDbContext
    : IdentityDbContext<AppUser, IdentityRole<int>, int>
{
    public DbSet<Quiz> Quizzes { get; set; } = null!;
    public DbSet<Category> Categories { get; set; } = null!;
    protected override void OnModelCreating(ModelBuilder builder)
    {
        builder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);
    }
}
""",
            )
            self._write(
                root,
                "backend/QuizMate.Infrastructure/Data/Configurations/Quizzes/QuizConfiguration.cs",
                """namespace QuizMate.Infrastructure.Data.Configurations.Quizzes;
public sealed class QuizConfiguration : IEntityTypeConfiguration<Quiz>
{
    public void Configure(EntityTypeBuilder<Quiz> entity)
    {
        entity.ToTable("quizzes", table => { table.HasCheckConstraint("ck_quizzes_title", "true"); });
        entity.HasIndex(q => q.Title).IsUnique().HasDatabaseName("ux_quizzes_title");
        entity.HasOne(q => q.Category).WithMany().HasForeignKey(q => q.CategoryId).OnDelete(DeleteBehavior.Restrict);
    }
}
""",
            )
            self._write(
                root,
                "backend/QuizMate.Domain/Results/DomainEvents/ResultSubmittedDomainEvent.cs",
                "namespace QuizMate.Domain.Results.DomainEvents;\npublic sealed record ResultSubmittedDomainEvent(int QuizId, int UserId) : IDomainEvent;\n",
            )
            self._write(
                root,
                "backend/QuizMate.Application/DomainEventHandlers/ResultSubmittedDomainEventHandler.cs",
                "namespace QuizMate.Application.DomainEventHandlers;\ninternal sealed class ResultSubmittedDomainEventHandler : IDomainEventHandler<ResultSubmittedDomainEvent> {}\n",
            )
            self._write(
                root,
                "backend/QuizMate.Application/Leaderboards/Jobs/RebuildJob.cs",
                "namespace QuizMate.Application.Leaderboards.Jobs;\npublic sealed class RebuildJob : BaseJob {}\n",
            )
            self._write(
                root,
                "backend/QuizMate.Infrastructure/Hangfire/Bootstrapper.cs",
                'namespace QuizMate.Infrastructure.Hangfire;\npublic class Bootstrapper { public void Run(IRecurringJobManager r) { r.AddOrUpdate<RebuildJob>("id", j => j.Run(), Cron.Hourly()); } }\n',
            )
            self._write(
                root,
                "backend/QuizMate.Api/Hubs/WebSocketHub.cs",
                "namespace QuizMate.Api.Hubs;\n[Authorize]\npublic class WebSocketHub : Hub\n{\n    public override Task OnConnectedAsync() => Task.CompletedTask;\n}\n",
            )
            self._write(
                root,
                "backend/QuizMate.Api/Extensions/WebApplicationExtensions.cs",
                'namespace QuizMate.Api.Extensions;\ninternal static class WebApplicationExtensions { internal const string HubPath = "/hubs/websocket"; public static void Use(WebApplication app) { app.MapHub<WebSocketHub>(HubPath); } }\n',
            )
            self._write(
                root,
                "backend/QuizMate.Contracts/Quizzes/Responses/QuizSummaryResponse.cs",
                """namespace QuizMate.Contracts.Quizzes.Responses;
public sealed class QuizSummaryResponse { public int Id { get; set; } public NestedItem Item { get; set; } = null!; }
public sealed record NestedItem(string Label);
""",
            )

            sc = kb.Scanner(kb.BACKEND)
            sc.load()
            dbs = kb.DbScanner(sc)
            ctxs, ents = dbs.entities()
            self.assertEqual(len(ctxs), 1)
            by_name = {e["name"]: e for e in ents}
            self.assertEqual(by_name["Category"]["table"], "Categories")
            self.assertEqual(by_name["Quiz"]["table"], "quizzes")
            self.assertEqual(by_name["Quiz"]["key"], ["Id"])
            self.assertEqual(len(by_name["Quiz"]["files"]), 2)
            self.assertEqual(by_name["Quiz"]["indexes"][0]["name"], "ux_quizzes_title")
            self.assertEqual(by_name["Quiz"]["check_constraints"], ["ck_quizzes_title"])

            evs = dbs.events()
            self.assertEqual(evs[0]["name"], "ResultSubmittedDomainEvent")
            self.assertEqual(evs[0]["handlers"][0]["class"], "ResultSubmittedDomainEventHandler")

            jobs = dbs.jobs()
            self.assertEqual(jobs[0]["name"], "RebuildJob")
            self.assertEqual(jobs[0]["recurring"], ["Cron.Hourly()"])

            hubs = dbs.hubs()
            self.assertEqual(hubs[0]["route"], "/hubs/websocket")
            self.assertEqual(hubs[0]["methods"], ["OnConnectedAsync"])

            cat = {"operations": [{"params": [], "response": "PagingResult<QuizSummaryResponse>"}]}
            dtos = dbs.dtos(cat)
            self.assertIn("QuizSummaryResponse", dtos)
            self.assertIn("NestedItem", dtos)
            self.assertEqual(dtos["NestedItem"]["fields"], [{"name": "Label", "type": "string"}])

    def test_check_flags_stale_bad_overlay_and_dangling_path(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self._point_to_temp(root)
            self._write(root, "backend/QuizMate.Api/Controllers/PingController.cs", "namespace QuizMate.Api.Controllers;\n[Route(\"api/ping\")]\npublic sealed class PingController : ControllerBase { [HttpGet] public string Get() => \"ok\"; }\n")
            self._write(root, "kb/digest.md", "# Digest\n\nSee `backend/does/not/exist.cs`.\n")
            self._write(root, "kb/api/overlay.json", json.dumps({"operations": {"Missing.Op": {"status": "legacy"}}}) + "\n")
            self._write(
                root,
                "kb/patterns/bad.md",
                "---\nkind: pattern\nname: wrong-name\n---\n\nbody\n",
            )
            buf = io.StringIO()
            with contextlib.redirect_stdout(buf):
                rc = kb.cmd_check(None)
            out = buf.getvalue()
            self.assertEqual(rc, 1)
            self.assertIn("missing (run python3 tools/kb.py generate)", out)
            self.assertIn("operation 'Missing.Op' is not in catalog", out)
            self.assertIn("path does not exist: backend/does/not/exist.cs", out)
            self.assertIn("differs from file name", out)

    def test_real_repo_kb_check_and_retrieval(self):
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            rc = kb.cmd_check(None)
        self.assertEqual(rc, 0, buf.getvalue())
        self.assertIn("0 errors, 0 warnings", buf.getvalue())

        for fn, ns_args in [
            (kb.cmd_search, kb.build_parser().parse_args(["search", "quiz"])),
            (kb.cmd_show, kb.build_parser().parse_args(["show", "QuizReview"])),
            (kb.cmd_resolve, kb.build_parser().parse_args(["resolve", "GET", "/api/quizzes/1/reviews"])),
            (kb.cmd_area, kb.build_parser().parse_args(["area", "quizzes"])),
            (kb.cmd_exemplar, kb.build_parser().parse_args(["exemplar", "command-endpoint"])),
        ]:
            out = io.StringIO()
            with contextlib.redirect_stdout(out):
                code = fn(ns_args)
            self.assertEqual(code, 0, out.getvalue())
            self.assertTrue(out.getvalue().strip())


if __name__ == "__main__":
    unittest.main()
