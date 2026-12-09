using System.Reflection;
using System.Runtime.CompilerServices;
using QuizMate.Application;
using QuizMate.Domain.Common;

namespace QuizMate.ArchitectureTests;

/// <summary>
/// Freezes the legacy layout described in docs/architecture/refactoring-guidelines.md. New code goes into the
/// feature-folder layout of Quiz Reviews, so a new type in a legacy namespace fails. Each migration pull request
/// removes the entries of the types it moves; a stale entry fails too. Step 8 of the roadmap deletes this test.
/// </summary>
public sealed class LegacyLayoutTests
{
    private static readonly Assembly[] Assemblies =
    [
        typeof(Entity).Assembly,
        typeof(QuizMate.Contracts.Common.PagingRequest).Assembly,
        typeof(DependencyInjection).Assembly,
        typeof(QuizMate.Infrastructure.DependencyInjection).Assembly,
    ];

    /// <summary>Namespaces that only hold code written before the reference layout.</summary>
    private static readonly HashSet<string> LegacyNamespaces =
    [
        "QuizMate.Domain.Entities",
        "QuizMate.Domain.Events",
        "QuizMate.Domain.Repositories",
        "QuizMate.Contracts.Account",
        "QuizMate.Contracts.Answer",
        "QuizMate.Contracts.Category",
        "QuizMate.Contracts.Question",
        "QuizMate.Contracts.Quiz",
        "QuizMate.Contracts.QuizSession",
        "QuizMate.Contracts.QuizSessionParticipant",
        "QuizMate.Contracts.Result",
        "QuizMate.Contracts.ResultAnswer",
        "QuizMate.Application.Account",
        "QuizMate.Application.Categories",
        "QuizMate.Application.Mappers",
        "QuizMate.Application.Quizzes",
        "QuizMate.Application.QuizSessions",
        "QuizMate.Application.Results",
        "QuizMate.Application.SavedQuizzes",
        "QuizMate.Infrastructure.Repositories",
    ];

    /// <summary>
    /// Types that belong in a legacy namespace in the target layout too: query extensions at an area root, and the
    /// repository base class. Access rules are not among them: they live in the feature service that uses them.
    /// </summary>
    private static bool IsPermanent(Type type) =>
        type.Namespace!.StartsWith("QuizMate.Application.", StringComparison.Ordinal)
            && type.Name.EndsWith("QueryExtensions", StringComparison.Ordinal)
        || type.Namespace == "QuizMate.Infrastructure.Repositories" && type.Name == "Repository`1";

    /// <summary>The legacy types still waiting for migration. Remove entries as their feature moves; never add one.</summary>
    private static readonly HashSet<string> NotYetMigrated =
    [
        // Domain
        "QuizMate.Domain.Entities.AppUser",
    ];

    [Fact]
    public void LegacyNamespaces_GetNoNewTypes()
    {
        var offenders = LegacyTypes()
            .Where(name => !NotYetMigrated.Contains(name))
            .Select(name => $"{name} is new code in a legacy namespace; use the feature-folder layout of Quiz Reviews");

        Assert.Empty(offenders);
    }

    [Fact]
    public void NotYetMigratedList_HasNoStaleEntries()
    {
        var legacyTypes = LegacyTypes().ToHashSet();

        var stale = NotYetMigrated.Where(name => !legacyTypes.Contains(name))
            .Select(name => $"{name} has moved; remove it from {nameof(NotYetMigrated)}");

        Assert.Empty(stale);
    }

    private static IEnumerable<string> LegacyTypes() =>
        Assemblies.SelectMany(assembly => assembly.GetTypes())
            .Where(type => !type.IsNested && type.Namespace != null && LegacyNamespaces.Contains(type.Namespace))
            .Where(type => !type.IsDefined(typeof(CompilerGeneratedAttribute), inherit: false) && !type.Name.StartsWith('<'))
            .Where(type => !IsPermanent(type))
            .Select(type => type.FullName!);
}
