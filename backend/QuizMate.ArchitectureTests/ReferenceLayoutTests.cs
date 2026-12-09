using System.Collections;
using System.ComponentModel.DataAnnotations.Schema;
using System.Reflection;
using QuizMate.Application;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Domain.Common;

namespace QuizMate.ArchitectureTests;

/// <summary>
/// Rules of the reference layout in docs/architecture. They apply to code written in that layout (feature folders
/// under <c>&lt;Area&gt;/Commands</c> and <c>&lt;Area&gt;/Queries</c>, entities deriving from <see cref="EntityBase"/>),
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
            .Where(t => typeof(EntityBase).IsAssignableFrom(t) && !t.IsAbstract)
            .SelectMany(t => t.GetProperties(BindingFlags.Public | BindingFlags.Instance)
                .Where(p => p.SetMethod is { IsPublic: true })
                .Select(p => $"{t.Name}.{p.Name}"));

        Assert.Empty(offenders);
    }

    [Fact]
    public void Entities_SupportLazyLoadingProxies()
    {
        var entityTypes = Domain.GetTypes()
            .Where(t => t is { IsClass: true, IsAbstract: false }
                && (typeof(EntityBase).IsAssignableFrom(t) || t.Name == "AppUser"))
            .ToHashSet();

        var offenders = new List<string>();
        foreach (var type in entityTypes)
        {
            if (type.IsSealed)
            {
                offenders.Add($"{type.Name} is sealed (proxies require non-sealed entities)");
            }

            var ctor = type.GetConstructor(
                BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic,
                binder: null,
                Type.EmptyTypes,
                modifiers: null);
            if (ctor is not { IsPublic: true } && ctor is not { IsFamily: true })
            {
                offenders.Add($"{type.Name} needs a public or protected parameterless constructor");
            }

            foreach (var property in type.GetProperties(BindingFlags.Public | BindingFlags.Instance | BindingFlags.DeclaredOnly))
            {
                if (!IsNavigationProperty(property, entityTypes))
                {
                    continue;
                }

                if (property.GetMethod is not { IsVirtual: true } || property.GetMethod.IsFinal)
                {
                    offenders.Add($"{type.Name}.{property.Name} must be virtual for lazy loading");
                }
            }
        }

        Assert.Empty(offenders);
    }

    [Fact]
    public void DomainEvents_AreRecordsCarryingNoEntities()
    {
        var offenders = Domain.GetTypes()
            .Where(t => t is { IsClass: true, IsAbstract: false } && typeof(IDomainEvent).IsAssignableFrom(t))
            .Where(t => t.GetMethod("<Clone>$") == null
                || t.GetProperties().Any(p => typeof(IEntityBase).IsAssignableFrom(p.PropertyType) || p.PropertyType.Namespace?.EndsWith(".Entities") == true))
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

    [Fact]
    public void UnitOfWork_DoesNotExposeRepositoryProperties()
    {
        Assert.Empty(typeof(IUnitOfWork).GetProperties());
    }

    [Fact]
    public void DomainEntities_HaveNoEfTableAttributes()
    {
        var offenders = Domain.GetTypes()
            .Where(t => typeof(EntityBase).IsAssignableFrom(t) && t.IsDefined(typeof(TableAttribute), inherit: false))
            .Select(t => t.Name);

        Assert.Empty(offenders);
    }

    [Fact]
    public void Application_DoesNotDependOnIFormFile()
    {
        const string formFileType = "Microsoft.AspNetCore.Http.IFormFile";
        var offenders = new List<string>();

        foreach (var type in Application.GetTypes())
        {
            foreach (var prop in type.GetProperties(BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance | BindingFlags.Static | BindingFlags.DeclaredOnly))
            {
                if (prop.PropertyType.FullName == formFileType)
                {
                    offenders.Add($"{type.FullName}.{prop.Name}");
                }
            }

            foreach (var field in type.GetFields(BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance | BindingFlags.Static | BindingFlags.DeclaredOnly))
            {
                if (field.FieldType.FullName == formFileType)
                {
                    offenders.Add($"{type.FullName}.{field.Name}");
                }
            }

            foreach (var ctor in type.GetConstructors(BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance | BindingFlags.DeclaredOnly))
            {
                foreach (var parameter in ctor.GetParameters().Where(p => p.ParameterType.FullName == formFileType))
                {
                    offenders.Add($"{type.FullName}..ctor({parameter.Name})");
                }
            }

            foreach (var method in type.GetMethods(BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance | BindingFlags.Static | BindingFlags.DeclaredOnly))
            {
                if (method.ReturnType.FullName == formFileType
                    || method.GetParameters().Any(p => p.ParameterType.FullName == formFileType))
                {
                    offenders.Add($"{type.FullName}.{method.Name}");
                }
            }
        }

        Assert.Empty(offenders);
    }

    private static IEnumerable<Type> MessageTypes() =>
        Application.GetTypes().Where(t => t is { IsClass: true, IsAbstract: false }
            && (Implements(t, typeof(ICommand<>)) || Implements(t, typeof(IQuery<>))));

    private static bool Implements(Type type, Type openGeneric) =>
        type.GetInterfaces().Any(i => i.IsGenericType && i.GetGenericTypeDefinition() == openGeneric);

    private static bool IsNavigationProperty(PropertyInfo property, HashSet<Type> entityTypes)
    {
        if (property.SetMethod == null)
        {
            return false;
        }

        var propertyType = property.PropertyType;
        if (entityTypes.Contains(propertyType))
        {
            return true;
        }

        if (propertyType == typeof(string) || !propertyType.IsGenericType)
        {
            return false;
        }

        return propertyType.GetGenericArguments().Any(entityTypes.Contains)
            && typeof(IEnumerable).IsAssignableFrom(propertyType);
    }

    /// <summary>Whether the type is in an <c>&lt;Area&gt;.&lt;folder&gt;.&lt;Feature&gt;</c> namespace of the reference layout.</summary>
    private static bool IsInFolder(Type type, string folder) =>
        type.Namespace?.Split('.').SkipLast(1).Contains(folder) == true;
}
