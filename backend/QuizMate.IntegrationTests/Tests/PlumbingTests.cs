using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using QuizMate.Application;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Interfaces;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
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
            await Assert.ThrowsAsync<InvalidOperationException>(() => unitOfWork.ExecuteTransactionAsync(async ct =>
            {
                await unitOfWork.CategoryRepository.CreateCategoryAsync(new Category { Name = name });
                await unitOfWork.SaveChangesAsync(ct);
                throw new InvalidOperationException("abort");
            }));
        }

        using var verify = api.Services.CreateScope();
        Assert.False(await verify.ServiceProvider.GetRequiredService<ApplicationDbContext>().Categories.AnyAsync(c => c.Name == name));
    }

    [Fact]
    public async Task SaveChanges_StampsCreatedAt()
    {
        using var scope = api.Services.CreateScope();
        var unitOfWork = scope.ServiceProvider.GetRequiredService<IUnitOfWork>();
        var category = new Category { Name = $"Stamped {Guid.NewGuid():N}", CreatedAt = DateTime.UnixEpoch };

        await unitOfWork.CategoryRepository.CreateCategoryAsync(category);
        await unitOfWork.SaveChangesAsync();

        Assert.InRange(category.CreatedAt, DateTime.UtcNow.AddMinutes(-1), DateTime.UtcNow.AddMinutes(1));
    }
}
