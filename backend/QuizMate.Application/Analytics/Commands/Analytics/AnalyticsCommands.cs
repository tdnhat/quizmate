using QuizMate.Application.Abstractions.Messaging;

namespace QuizMate.Application.Analytics.Commands.Analytics
{
    public record MarkWeeklyDigestAsReadCommand(int Id) : ICommand;

    internal sealed class MarkWeeklyDigestAsReadCommandHandler
        : ICommandHandler<MarkWeeklyDigestAsReadCommand, Unit>
    {
        private readonly IAnalyticsCommandService _analyticsCommandService;

        public MarkWeeklyDigestAsReadCommandHandler(IAnalyticsCommandService analyticsCommandService)
        {
            _analyticsCommandService = analyticsCommandService;
        }

        public async Task<Unit> HandleAsync(MarkWeeklyDigestAsReadCommand command, CancellationToken cancellationToken)
        {
            await _analyticsCommandService.MarkWeeklyDigestAsReadAsync(command.Id, cancellationToken);
            return Unit.Value;
        }
    }
}
