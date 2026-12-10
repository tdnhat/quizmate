using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Analytics.Requests;
using QuizMate.Contracts.Analytics.Responses;

namespace QuizMate.Application.Analytics.Commands.Analytics
{
    public record CreateSmartPracticeCommand(CreateSmartPracticeRequest Request) : ICommand<SmartPracticeResponse>;

    internal sealed class CreateSmartPracticeCommandHandler
        : ICommandHandler<CreateSmartPracticeCommand, SmartPracticeResponse>
    {
        private readonly IAnalyticsCommandService _service;

        public CreateSmartPracticeCommandHandler(IAnalyticsCommandService service)
        {
            _service = service;
        }

        public Task<SmartPracticeResponse> HandleAsync(CreateSmartPracticeCommand command, CancellationToken cancellationToken) =>
            _service.CreateSmartPracticeAsync(command.Request, cancellationToken);
    }

    public record CreateRemedialAssignmentCommand(int ClassroomId, CreateRemedialAssignmentRequest Request) : ICommand<RemedialAssignmentResponse>;

    internal sealed class CreateRemedialAssignmentCommandHandler
        : ICommandHandler<CreateRemedialAssignmentCommand, RemedialAssignmentResponse>
    {
        private readonly IAnalyticsCommandService _service;

        public CreateRemedialAssignmentCommandHandler(IAnalyticsCommandService service)
        {
            _service = service;
        }

        public Task<RemedialAssignmentResponse> HandleAsync(CreateRemedialAssignmentCommand command, CancellationToken cancellationToken) =>
            _service.CreateRemedialAssignmentAsync(command.ClassroomId, command.Request, cancellationToken);
    }

    public record MarkWeeklyDigestAsReadCommand(int Id) : ICommand;

    internal sealed class MarkWeeklyDigestAsReadCommandHandler
        : ICommandHandler<MarkWeeklyDigestAsReadCommand, Unit>
    {
        private readonly IAnalyticsCommandService _service;

        public MarkWeeklyDigestAsReadCommandHandler(IAnalyticsCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(MarkWeeklyDigestAsReadCommand command, CancellationToken cancellationToken)
        {
            await _service.MarkWeeklyDigestAsReadAsync(command.Id, cancellationToken);
            return Unit.Value;
        }
    }
}
