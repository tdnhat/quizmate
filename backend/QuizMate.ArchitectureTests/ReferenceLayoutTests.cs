using System.Reflection;
using QuizMate.Application;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Interfaces;
using QuizMate.Domain.Common;

namespace QuizMate.ArchitectureTests;

/// <summary>
/// Rules of the reference layout in docs/architecture. They apply to code written in that layout (feature folders
/// under <c>&lt;Area&gt;/Commands</c> and <c>&lt;Area&gt;/Queries</c>, entities deriving from <see cref="Entity"/>),
/// so legacy features keep passing until they are migrated.
/// </summary>
public sealed class ReferenceLayoutTests
{
    private static readonly Assembly Application = typeof(DependencyInjection).Assembly;
    private static readonly Assembly Domain = typeof(Entity).Assembly;
    private static readonly Assembly Infrastructure = typeof(QuizMate.Infrastructure.DependencyInjection).Assembly;

    private const string DomainEventHandlersNamespace = "QuizMate.Application.DomainEventHandlers";

    [Fact]
    public void FeatureFolders_HoldOnlyTheirKindOfMessage()
    {
        var offenders = MessageTypes()
            .Where(t => IsInFolder(t, "Commands") && !Implements(t, typeof(ICommand<>))
                || IsInFolder(t, "Queries") && !Implements(t, typeof(IQuery<>)))
            .Select(t => $"{t.FullName} is in the wrong folder");

        Assert.Empty(offenders);
    }

    [Fact]
    public void FeatureFolderHandlers_AreNamedAfterTheirMessageAndSitBesideIt()
    {
        var offenders = DependencyInjection.FindHandlers(Application)
            .Select(h => (Message: h.Service.GetGenericArguments()[0], h.Implementation))
            .Where(h => IsInFolder(h.Message, "Commands") || IsInFolder(h.Message, "Queries"))
            .Where(h => h.Implementation.Name != h.Message.Name + "Handler" || h.Implementation.Namespace != h.Message.Namespace)
            .Select(h => $"{h.Implementation.FullName} handles {h.Message.FullName}");

        Assert.Empty(offenders);
    }

    [Fact]
    public void QueryServices_DoNotDependOnTheUnitOfWork()
    {
        var offenders = Application.GetTypes()
            .Where(t => t.IsClass && t.Name.EndsWith("QueryService", StringComparison.Ordinal))
            .Where(t => t.GetConstructors().SelectMany(c => c.GetParameters()).Any(p => p.ParameterType == typeof(IUnitOfWork)))
            .Select(t => t.FullName);

        Assert.Empty(offenders);
    }

    [Fact]
    public void Entities_ChangeStateOnlyThroughBehaviourMethods()
    {
        var offenders = Domain.GetTypes()
            .Where(t => t.IsSubclassOf(typeof(Entity)))
            .SelectMany(t => t.GetProperties(BindingFlags.Public | BindingFlags.Instance)
                .Where(p => p.SetMethod is { IsPublic: true })
                .Select(p => $"{t.Name}.{p.Name}"));

        Assert.Empty(offenders);
    }

    [Fact]
    public void DomainEvents_AreRecordsCarryingNoEntities()
    {
        var offenders = Domain.GetTypes()
            .Where(t => t is { IsClass: true, IsAbstract: false } && typeof(IDomainEvent).IsAssignableFrom(t))
            .Where(t => t.GetMethod("<Clone>$") == null
                || t.GetProperties().Any(p => typeof(Entity).IsAssignableFrom(p.PropertyType) || p.PropertyType.Namespace?.EndsWith(".Entities") == true))
            .Select(t => t.FullName);

        Assert.Empty(offenders);
    }

    [Fact]
    public void DomainEventHandlers_AreNamedAfterTheirEventInOneFolder()
    {
        var offenders = DependencyInjection.FindDomainEventHandlers(Application)
            .Select(h => (Event: h.Service.GetGenericArguments()[0], h.Implementation))
            .Where(h => h.Implementation.Namespace != DomainEventHandlersNamespace || h.Implementation.Name != h.Event.Name + "Handler")
            .Select(h => $"{h.Implementation.FullName} handles {h.Event.Name}");

        Assert.Empty(offenders);
    }

    [Fact]
    public void RepositoryInterfaces_HaveExactlyOneImplementation()
    {
        var implementations = QuizMate.Infrastructure.DependencyInjection.FindRepositories(Infrastructure)
            .GroupBy(r => r.Service)
            .ToDictionary(g => g.Key, g => g.Count());

        var offenders = Domain.GetTypes()
            .Where(t => t.IsInterface && t.GetInterfaces().Any(i => i.IsGenericType && i.GetGenericTypeDefinition() == typeof(IRepository<>)))
            .Where(t => implementations.GetValueOrDefault(t) != 1)
            .Select(t => $"{t.FullName}: {implementations.GetValueOrDefault(t)} implementations");

        Assert.Empty(offenders);
    }

    private static IEnumerable<Type> MessageTypes() =>
        Application.GetTypes().Where(t => t is { IsClass: true, IsAbstract: false }
            && (Implements(t, typeof(ICommand<>)) || Implements(t, typeof(IQuery<>))));

    private static bool Implements(Type type, Type openGeneric) =>
        type.GetInterfaces().Any(i => i.IsGenericType && i.GetGenericTypeDefinition() == openGeneric);

    /// <summary>Whether the type is in an <c>&lt;Area&gt;.&lt;folder&gt;.&lt;Feature&gt;</c> namespace of the reference layout.</summary>
    private static bool IsInFolder(Type type, string folder) =>
        type.Namespace?.Split('.').SkipLast(1).Contains(folder) == true;
}
