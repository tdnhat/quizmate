using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Analytics.Requests;
using QuizMate.Contracts.Analytics.Responses;

namespace QuizMate.Application.Analytics.Commands.Analytics
{
    public record CreateSmartPracticeCommand(CreateSmartPracticeRequest Request) : ICommand<SmartPracticeResponse>;

    internal sealed class CreateSmartPracticeCommandHandler
        : ICommandHandler<CreateSmartPracticeCommand, SmartPracticeResponse>
    {
        private readonly IAnalyticsCommandService _analyticsCommandService;

        public CreateSmartPracticeCommandHandler(IAnalyticsCommandService analyticsCommandService)
        {
            _analyticsCommandService = analyticsCommandService;
        }

        public Task<SmartPracticeResponse> HandleAsync(CreateSmartPracticeCommand command, CancellationToken cancellationToken) =>
            _analyticsCommandService.CreateSmartPracticeAsync(command.Request, cancellationToken);
    }

    public record CreateRemedialAssignmentCommand(int ClassroomId, CreateRemedialAssignmentRequest Request) : ICommand<RemedialAssignmentResponse>;

    internal sealed class CreateRemedialAssignmentCommandHandler
        : ICommandHandler<CreateRemedialAssignmentCommand, RemedialAssignmentResponse>
    {
        private readonly IAnalyticsCommandService _analyticsCommandService;

        public CreateRemedialAssignmentCommandHandler(IAnalyticsCommandService analyticsCommandService)
        {
            _analyticsCommandService = analyticsCommandService;
        }

        public Task<RemedialAssignmentResponse> HandleAsync(CreateRemedialAssignmentCommand command, CancellationToken cancellationToken) =>
            _analyticsCommandService.CreateRemedialAssignmentAsync(command.ClassroomId, command.Request, cancellationToken);
    }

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
