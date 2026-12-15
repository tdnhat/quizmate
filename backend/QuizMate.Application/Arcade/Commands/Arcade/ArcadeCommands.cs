using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Arcade;

namespace QuizMate.Application.Arcade.Commands.Arcade
{
    internal interface IArcadeCommandService : IFeatureService
    {
        Task<int> SaveTreasureAsync(TreasureProgressDto request, CancellationToken ct);
        Task<int> ImportAsync(ImportArcadeRequest request, CancellationToken cancellationToken);
        Task<int> StartAsync(StartArcadeRequest request, CancellationToken cancellationToken);
        Task<ArcadeFeedbackResponse> CheckAsync(int id, CheckArcadeRequest request, CancellationToken cancellationToken);
        Task<int> RetryAsync(int id, CancellationToken cancellationToken);
        Task<int> FinishAsync(int id, CancellationToken cancellationToken);
    }

    public sealed record ImportArcadeCommand(ImportArcadeRequest Request) : ICommand<int>;

    internal sealed class ImportArcadeCommandHandler
        : ICommandHandler<ImportArcadeCommand, int>
    {
        private readonly IArcadeCommandService _arcadeCommandService;

        public ImportArcadeCommandHandler(IArcadeCommandService arcadeCommandService)
        {
            _arcadeCommandService = arcadeCommandService;
        }

        public Task<int> HandleAsync(ImportArcadeCommand message, CancellationToken cancellationToken) =>
            _arcadeCommandService.ImportAsync(message.Request, cancellationToken);
    }

    public sealed record StartArcadeCommand(StartArcadeRequest Request) : ICommand<int>;

    internal sealed class StartArcadeCommandHandler
        : ICommandHandler<StartArcadeCommand, int>
    {
        private readonly IArcadeCommandService _arcadeCommandService;

        public StartArcadeCommandHandler(IArcadeCommandService arcadeCommandService)
        {
            _arcadeCommandService = arcadeCommandService;
        }

        public Task<int> HandleAsync(StartArcadeCommand message, CancellationToken cancellationToken) =>
            _arcadeCommandService.StartAsync(message.Request, cancellationToken);
    }

    public sealed record CheckArcadeCommand(int Id, CheckArcadeRequest Request) : ICommand<ArcadeFeedbackResponse>;

    internal sealed class CheckArcadeCommandHandler
        : ICommandHandler<CheckArcadeCommand, ArcadeFeedbackResponse>
    {
        private readonly IArcadeCommandService _arcadeCommandService;

        public CheckArcadeCommandHandler(IArcadeCommandService arcadeCommandService)
        {
            _arcadeCommandService = arcadeCommandService;
        }

        public Task<ArcadeFeedbackResponse> HandleAsync(CheckArcadeCommand message, CancellationToken cancellationToken) =>
            _arcadeCommandService.CheckAsync(message.Id, message.Request, cancellationToken);
    }

    public sealed record RetryArcadeCommand(int Id) : ICommand<int>;

    internal sealed class RetryArcadeCommandHandler
        : ICommandHandler<RetryArcadeCommand, int>
    {
        private readonly IArcadeCommandService _arcadeCommandService;

        public RetryArcadeCommandHandler(IArcadeCommandService arcadeCommandService)
        {
            _arcadeCommandService = arcadeCommandService;
        }

        public Task<int> HandleAsync(RetryArcadeCommand message, CancellationToken cancellationToken) =>
            _arcadeCommandService.RetryAsync(message.Id, cancellationToken);
    }

    public sealed record FinishArcadeCommand(int Id) : ICommand<int>;

    internal sealed class FinishArcadeCommandHandler
        : ICommandHandler<FinishArcadeCommand, int>
    {
        private readonly IArcadeCommandService _arcadeCommandService;

        public FinishArcadeCommandHandler(IArcadeCommandService arcadeCommandService)
        {
            _arcadeCommandService = arcadeCommandService;
        }

        public Task<int> HandleAsync(FinishArcadeCommand message, CancellationToken cancellationToken) =>
            _arcadeCommandService.FinishAsync(message.Id, cancellationToken);
    }

    public sealed record SaveTreasureCommand(TreasureProgressDto Request) : ICommand<int>;

    internal sealed class SaveTreasureCommandHandler(IArcadeCommandService service)
        : ICommandHandler<SaveTreasureCommand, int>
    {
        public Task<int> HandleAsync(SaveTreasureCommand message, CancellationToken ct) =>
            service.SaveTreasureAsync(message.Request, ct);
    }
}
