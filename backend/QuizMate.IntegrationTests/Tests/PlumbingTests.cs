using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using QuizMate.Application;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Domain.Categories.Entities;
using QuizMate.Domain.Categories.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Infrastructure.Data;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

/// <summary>Dispatchers and the unit of work, exercised without HTTP.</summary>
[Collection(ApiCollection.Name)]
public sealed class PlumbingTests(QuizMateApiFactory api)
{
    public sealed record Add(int A, int B) : ICommand<int>;
    public sealed record Echo(string Text) : IQuery<string>;
    public sealed record Fail : ICommand;

    public sealed class AddHandler : ICommandHandler<Add, int>
    {
        public Task<int> HandleAsync(Add command, CancellationToken cancellationToken) => Task.FromResult(command.A + command.B);
    }

    public sealed class EchoHandler : IQueryHandler<Echo, string>
    {
        public Task<string> HandleAsync(Echo query, CancellationToken cancellationToken) => Task.FromResult(query.Text);
    }

    public sealed class FailHandler : ICommandHandler<Fail, Unit>
    {
        public Task<Unit> HandleAsync(Fail command, CancellationToken cancellationToken) => throw new NotFoundException("missing");
    }

    /// <summary>
    /// Every scanned command, query and domain event handler and every job resolves in the real host with all its
    /// dependencies. A domain event handler that cannot be built fails the save that raised its event, and a job
    /// fails only when Hangfire runs it, so both are caught here instead.
    /// </summary>
    [Fact]
    public void ApiHost_ResolvesEveryHandlerAndJob()
    {
        var application = typeof(QuizMate.Application.DependencyInjection).Assembly;
        var handlers = QuizMate.Application.DependencyInjection.FindHandlers(application)
            .Concat(QuizMate.Application.DependencyInjection.FindDomainEventHandlers(application));
        var jobs = application.GetTypes()
            .Where(type => type is { IsClass: true, IsAbstract: false } && typeof(BaseJob).IsAssignableFrom(type));

        using var scope = api.Services.CreateScope();
        var failures = new List<string>();
        foreach (var (service, implementation) in handlers)
        {
            Check($"{implementation.FullName} as {service.Name}",
                () => scope.ServiceProvider.GetServices(service).Any(handler => handler!.GetType() == implementation));
        }
        foreach (var job in jobs)
        {
            Check(job.FullName!, () => scope.ServiceProvider.GetService(job) != null);
        }

        Assert.True(failures.Count == 0, "Not resolvable from the API host:\n" + string.Join("\n", failures));

        void Check(string name, Func<bool> resolves)
        {
            try
            {
                if (!resolves())
                {
                    failures.Add($"{name}: not registered");
                }
            }
            catch (Exception ex)
            {
                failures.Add($"{name}: {ex.Message}");
            }
        }
    }

    private static IServiceProvider Dispatchers() => new ServiceCollection()
        .AddApplication()
        .AddHandlersFromAssembly(typeof(PlumbingTests).Assembly)
        .BuildServiceProvider();

    [Fact]
    public async Task Dispatchers_RouteToTheScannedHandler()
    {
        using var scope = Dispatchers().CreateScope();

        Assert.Equal(5, await scope.ServiceProvider.GetRequiredService<ICommandDispatcher>().SendAsync(new Add(2, 3)));
        Assert.Equal("hi", await scope.ServiceProvider.GetRequiredService<IQueryDispatcher>().QueryAsync(new Echo("hi")));
    }

    [Fact]
    public async Task Dispatcher_RethrowsTheHandlersException()
    {
        using var scope = Dispatchers().CreateScope();

        await Assert.ThrowsAsync<NotFoundException>(() =>
            scope.ServiceProvider.GetRequiredService<ICommandDispatcher>().SendAsync(new Fail()));
    }

    [Fact]
    public async Task ExecuteTransaction_RollsBackWhenTheActionThrows()
    {
        var name = $"Rollback {Guid.NewGuid():N}";
        using (var scope = api.Services.CreateScope())
        {
            var unitOfWork = scope.ServiceProvider.GetRequiredService<IUnitOfWork>();
            var categories = scope.ServiceProvider.GetRequiredService<ICategoryRepository>();
            await Assert.ThrowsAsync<InvalidOperationException>(() => unitOfWork.ExecuteTransactionAsync(async ct =>
            {
                categories.Add(Category.Create(name, null, null, null));
                await unitOfWork.SaveChangesAsync(ct);
                throw new InvalidOperationException("abort");
            }));
        }

        using var verify = api.Services.CreateScope();
        Assert.False(await verify.ServiceProvider.GetRequiredService<ApplicationDbContext>().Categories.AnyAsync(c => c.Name == name));
    }

    [Fact]
    public async Task ExecuteTransaction_NestedCalls_ReuseActiveTransactionAndRollBackTogether()
    {
        var outerName = $"Outer {Guid.NewGuid():N}";
        var innerName = $"Inner {Guid.NewGuid():N}";
        using (var scope = api.Services.CreateScope())
        {
            var unitOfWork = scope.ServiceProvider.GetRequiredService<IUnitOfWork>();
            var categories = scope.ServiceProvider.GetRequiredService<ICategoryRepository>();
            await Assert.ThrowsAsync<InvalidOperationException>(() => unitOfWork.ExecuteTransactionAsync(async ct =>
            {
                categories.Add(Category.Create(outerName, null, null, null));
                await unitOfWork.SaveChangesAsync(ct);

                await unitOfWork.ExecuteTransactionAsync(async innerCt =>
                {
                    categories.Add(Category.Create(innerName, null, null, null));
                    await unitOfWork.SaveChangesAsync(innerCt);
                }, cancellationToken: ct);

                throw new InvalidOperationException("abort outer");
            }));
        }

        using var verify = api.Services.CreateScope();
        var db = verify.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        Assert.False(await db.Categories.AnyAsync(c => c.Name == outerName || c.Name == innerName));
    }

    [Fact]
    public async Task DbFactory_SharesSingleDbContextAcrossUnitOfWorkAndRepositories()
    {
        var name = $"Shared {Guid.NewGuid():N}";
        using (var scope = api.Services.CreateScope())
        {
            var unitOfWork = scope.ServiceProvider.GetRequiredService<IUnitOfWork>();
            var categories = scope.ServiceProvider.GetRequiredService<ICategoryRepository>();
            var genericCategories = scope.ServiceProvider.GetRequiredService<IRepository<Category>>();
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

            var category = Category.Create(name, null, null, null);
            categories.Add(category);

            Assert.Same(genericCategories.GetQuery(), genericCategories.GetQuery());
            Assert.Contains(db.ChangeTracker.Entries<Category>(), entry => ReferenceEquals(entry.Entity, category));
            Assert.True(await unitOfWork.SaveChangesAsync() > 0);
        }

        using var verify = api.Services.CreateScope();
        Assert.True(await verify.ServiceProvider.GetRequiredService<ApplicationDbContext>().Categories.AnyAsync(c => c.Name == name));
    }

    [Fact]
    public async Task SaveChanges_StampsCreatedAt()
    {
        using var scope = api.Services.CreateScope();
        var unitOfWork = scope.ServiceProvider.GetRequiredService<IUnitOfWork>();
        var categories = scope.ServiceProvider.GetRequiredService<ICategoryRepository>();
        var category = Category.Create($"Stamped {Guid.NewGuid():N}", null, null, null);
        Assert.Equal(default, category.CreatedAt);

        categories.Add(category);
        await unitOfWork.SaveChangesAsync();

        Assert.InRange(category.CreatedAt, DateTime.UtcNow.AddMinutes(-1), DateTime.UtcNow.AddMinutes(1));
    }

    [Fact]
    public async Task Repository_ExplicitLoadingAndLazyLoadingProxies_WorkWithinScope()
    {
        var createdQuiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var quizId = createdQuiz.Id;

        using var scope = api.Services.CreateScope();
        var quizzes = scope.ServiceProvider.GetRequiredService<IQuizRepository>();
        var quiz = await quizzes.GetAsync(q => q.Id == quizId);
        Assert.NotNull(quiz);

        // Lazy-loading proxy loads virtual reference navigation inside the active scope.
        Assert.NotNull(quiz.Category);
        Assert.Equal(quiz.CategoryId, quiz.Category.Id);

        // Explicit collection loading and QueryCollection work through the base Repository<T>.
        var questionCount = await quizzes.QueryCollection(quiz, q => q.Questions).CountAsync();
        Assert.True(questionCount > 0);
        await quizzes.LoadCollectionAsync(quiz, q => q.Questions);
        Assert.Equal(questionCount, quiz.Questions.Count);
    }
}
