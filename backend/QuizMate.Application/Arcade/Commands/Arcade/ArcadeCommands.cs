using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Arcade;

namespace QuizMate.Application.Arcade.Commands.Arcade;

internal interface IArcadeCommandService : IFeatureService
{
    Task<int> SaveTreasureAsync(TreasureProgressDto request, CancellationToken ct);
    Task<int> ImportAsync(ImportArcadeRequest request, CancellationToken ct);
    Task<int> StartAsync(StartArcadeRequest request, CancellationToken ct);
    Task<ArcadeFeedbackResponse> CheckAsync(int id, CheckArcadeRequest request, CancellationToken ct);
    Task<int> RetryAsync(int id, CancellationToken ct);
    Task<int> FinishAsync(int id, CancellationToken ct);
}

public sealed record ImportArcadeCommand(ImportArcadeRequest Request) : ICommand<int>;

internal sealed class ImportArcadeCommandHandler(IArcadeCommandService service)
    : ICommandHandler<ImportArcadeCommand, int>
{
    public Task<int> HandleAsync(ImportArcadeCommand message, CancellationToken ct) =>
        service.ImportAsync(message.Request, ct);
}

public sealed record StartArcadeCommand(StartArcadeRequest Request) : ICommand<int>;

internal sealed class StartArcadeCommandHandler(IArcadeCommandService service)
    : ICommandHandler<StartArcadeCommand, int>
{
    public Task<int> HandleAsync(StartArcadeCommand message, CancellationToken ct) =>
        service.StartAsync(message.Request, ct);
}

public sealed record CheckArcadeCommand(int Id, CheckArcadeRequest Request) : ICommand<ArcadeFeedbackResponse>;

internal sealed class CheckArcadeCommandHandler(IArcadeCommandService service)
    : ICommandHandler<CheckArcadeCommand, ArcadeFeedbackResponse>
{
    public Task<ArcadeFeedbackResponse> HandleAsync(CheckArcadeCommand message, CancellationToken ct) =>
        service.CheckAsync(message.Id, message.Request, ct);
}

public sealed record RetryArcadeCommand(int Id) : ICommand<int>;

internal sealed class RetryArcadeCommandHandler(IArcadeCommandService service)
    : ICommandHandler<RetryArcadeCommand, int>
{
    public Task<int> HandleAsync(RetryArcadeCommand message, CancellationToken ct) =>
        service.RetryAsync(message.Id, ct);
}

public sealed record FinishArcadeCommand(int Id) : ICommand<int>;

internal sealed class FinishArcadeCommandHandler(IArcadeCommandService service)
    : ICommandHandler<FinishArcadeCommand, int>
{
    public Task<int> HandleAsync(FinishArcadeCommand message, CancellationToken ct) =>
        service.FinishAsync(message.Id, ct);
}

public sealed record SaveTreasureCommand(TreasureProgressDto Request) : ICommand<int>;

internal sealed class SaveTreasureCommandHandler(IArcadeCommandService service)
    : ICommandHandler<SaveTreasureCommand, int>
{
    public Task<int> HandleAsync(SaveTreasureCommand message, CancellationToken ct) =>
        service.SaveTreasureAsync(message.Request, ct);
}
