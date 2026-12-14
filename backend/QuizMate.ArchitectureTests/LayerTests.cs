using Microsoft.Extensions.Logging;
using System.Linq.Expressions;
using System.Reflection;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Routing;
using Microsoft.AspNetCore.SignalR;
using QuizMate.Application;
using QuizMate.Application.Abstractions.Messaging;

namespace QuizMate.ArchitectureTests;

/// <summary>Reflection-based checks of the layering rules in kb/architecture/overview.md and kb/architecture/decisions.md.</summary>
public sealed class LayerTests
{
    private static readonly Assembly Api = typeof(Program).Assembly;
    private static readonly Assembly Application = typeof(DependencyInjection).Assembly;
    private static readonly Assembly Contracts = typeof(QuizMate.Contracts.Quizzes.Responses.QuizResponse).Assembly;
    private static readonly Assembly Domain = typeof(QuizMate.Domain.Quizzes.Entities.Quiz).Assembly;
    private static readonly Assembly Infrastructure = typeof(QuizMate.Infrastructure.Data.ApplicationDbContext).Assembly;

    /// <summary>
    /// Controllers and hubs not yet migrated to dispatchers (Phase 3). Remove each entry when its
    /// feature is migrated; the list must end up empty.
    /// </summary>
    private static readonly HashSet<string> NotYetMigrated = [];

    private static readonly Type[] AllowedEntryPointDependencies =
        [typeof(ICommandDispatcher), typeof(IQueryDispatcher), typeof(ILogger<>)];

    public static TheoryData<string, string[]> ForbiddenReferences => new()
    {
        { "QuizMate.Contracts", ["QuizMate.Application", "QuizMate.Infrastructure", "QuizMate.Api"] },
        { "QuizMate.Domain", ["QuizMate.Contracts", "QuizMate.Application", "QuizMate.Infrastructure", "QuizMate.Api"] },
        { "QuizMate.Application", ["QuizMate.Infrastructure", "QuizMate.Api"] },
        { "QuizMate.Infrastructure", ["QuizMate.Api"] },
    };

    [Theory]
    [MemberData(nameof(ForbiddenReferences))]
    public void Project_DoesNotReferenceOuterLayers(string project, string[] forbidden)
    {
        var assembly = new[] { Contracts, Domain, Application, Infrastructure }.Single(a => a.GetName().Name == project);

        var references = assembly.GetReferencedAssemblies().Select(r => r.Name).ToList();

        Assert.Empty(references.Intersect(forbidden));
    }

    [Fact]
    public void Contracts_HoldDataTypesAndSelections()
    {
        var offenders = Contracts.GetTypes()
            .Where(t => !t.IsNested && !IsCompilerGenerated(t))
            .Where(t => t.IsInterface || t.GetMethods(BindingFlags.Public | BindingFlags.Instance | BindingFlags.Static | BindingFlags.DeclaredOnly)
                .Any(m => !m.IsSpecialName && !IsRecordMember(m) && !IsProjection(m)))
            .Select(t => t.FullName);

        Assert.Empty(offenders);
    }

    [Fact]
    public void CommandsAndQueries_AreRecordsCarryingOnlyData()
    {
        var offenders = MessageTypes()
            .Where(t => !IsRecord(t) || t.GetProperties().Any(p => p.SetMethod is { IsPublic: true } && !IsInitOnly(p)))
            .Select(t => t.FullName);

        Assert.Empty(offenders);
    }

    [Fact]
    public void EveryCommandAndQuery_HasExactlyOneHandler()
    {
        var handlers = DependencyInjection.FindHandlers(Application)
            .GroupBy(h => h.Service.GetGenericArguments()[0])
            .ToDictionary(g => g.Key, g => g.Count());

        var offenders = MessageTypes()
            .Where(t => handlers.GetValueOrDefault(t) != 1)
            .Select(t => $"{t.FullName}: {handlers.GetValueOrDefault(t)} handlers");

        Assert.Empty(offenders);
    }

    [Fact]
    public void ControllersAndHubs_InjectOnlyDispatchers()
    {
        var offenders = EntryPoints()
            .Where(t => !NotYetMigrated.Contains(t.Name))
            .SelectMany(t => ConstructorDependencies(t)
                .Where(d => !AllowedEntryPointDependencies.Contains(d.IsGenericType ? d.GetGenericTypeDefinition() : d))
                .Select(d => $"{t.Name} injects {d.Name}"));

        Assert.Empty(offenders);
    }

    [Fact]
    public void NotYetMigratedList_HasNoStaleEntries()
    {
        var entryPoints = EntryPoints().ToDictionary(t => t.Name);

        var stale = NotYetMigrated.Where(name => !entryPoints.TryGetValue(name, out var type) ||
            ConstructorDependencies(type).All(d => AllowedEntryPointDependencies.Contains(d.IsGenericType ? d.GetGenericTypeDefinition() : d)));

        Assert.Empty(stale);
    }

    [Fact]
    public void Api_DoesNotDeclareRequestOrResponseDtos()
    {
        var offenders = Api.GetTypes()
            .Where(t => t.IsPublic && !IsCompilerGenerated(t))
            .Where(t => t.Name.EndsWith("Request", StringComparison.Ordinal) || t.Name.EndsWith("Response", StringComparison.Ordinal))
            .Select(t => t.FullName);

        Assert.Empty(offenders);
    }

    [Fact]
    public void ApiEndpoints_DeclareExplicitAuthorization()
    {
        var offenders = Api.GetTypes()
            .Where(t => t is { IsClass: true, IsAbstract: false } && typeof(ControllerBase).IsAssignableFrom(t))
            .SelectMany(controller => controller.GetMethods(BindingFlags.Public | BindingFlags.Instance)
                .Where(action => action.IsDefined(typeof(HttpMethodAttribute), inherit: true))
                .Where(action => !DeclaresAuthorization(action) && !DeclaresAuthorization(controller))
                .Select(action => $"{controller.Name}.{action.Name}"));

        Assert.Empty(offenders);
    }

    private static bool DeclaresAuthorization(MemberInfo member) =>
        member.GetCustomAttributes(inherit: true).Any(attribute => attribute is IAuthorizeData or IAllowAnonymous);

    private static IEnumerable<Type> EntryPoints() =>
        Api.GetTypes().Where(t => t is { IsClass: true, IsAbstract: false } &&
            (typeof(ControllerBase).IsAssignableFrom(t) || typeof(Hub).IsAssignableFrom(t)));

    private static IEnumerable<Type> ConstructorDependencies(Type type) =>
        type.GetConstructors().SelectMany(c => c.GetParameters()).Select(p => p.ParameterType).Distinct();

    private static IEnumerable<Type> MessageTypes() =>
        Application.GetTypes().Where(t => t is { IsClass: true, IsAbstract: false } && t.GetInterfaces().Any(i =>
            i.IsGenericType && (i.GetGenericTypeDefinition() == typeof(ICommand<>) || i.GetGenericTypeDefinition() == typeof(IQuery<>))));

    private static bool IsRecord(Type type) => type.GetMethod("<Clone>$") != null;

    private static bool IsInitOnly(PropertyInfo property) =>
        property.SetMethod!.ReturnParameter.GetRequiredCustomModifiers().Any(m => m.FullName == "System.Runtime.CompilerServices.IsExternalInit");

    private static bool IsRecordMember(MethodInfo method) =>
        method.Name is "<Clone>$" or "Equals" or "GetHashCode" or "ToString" or "Deconstruct" or "PrintMembers";

    /// <summary>Static <c>GetSelection()</c> projections are allowed on response DTOs (see the plan).</summary>
    private static bool IsProjection(MethodInfo method)
    {
        if (!method.IsStatic || method.Name != "GetSelection" ||
            !method.ReturnType.IsGenericType || method.ReturnType.GetGenericTypeDefinition() != typeof(Expression<>))
        {
            return false;
        }

        var selectorType = method.ReturnType.GetGenericArguments()[0];
        if (!selectorType.IsGenericType || selectorType.GetGenericTypeDefinition() != typeof(Func<,>))
        {
            return false;
        }

        var types = selectorType.GetGenericArguments();
        return types[0].Assembly == Domain && types[1] == method.DeclaringType;
    }

    private static bool IsCompilerGenerated(Type type) =>
        type.IsDefined(typeof(System.Runtime.CompilerServices.CompilerGeneratedAttribute)) || type.Name.StartsWith('<');
}
