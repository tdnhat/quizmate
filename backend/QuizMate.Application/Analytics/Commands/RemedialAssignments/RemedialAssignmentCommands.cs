using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Analytics.Requests;
using QuizMate.Contracts.Analytics.Responses;

namespace QuizMate.Application.Analytics.Commands.RemedialAssignments
{
    public record CreateRemedialAssignmentCommand(int ClassroomId, CreateRemedialAssignmentRequest Request) : ICommand<RemedialAssignmentResponse>;

    internal sealed class CreateRemedialAssignmentCommandHandler
        : ICommandHandler<CreateRemedialAssignmentCommand, RemedialAssignmentResponse>
    {
        private readonly IRemedialAssignmentCommandService _remedialAssignmentCommandService;

        public CreateRemedialAssignmentCommandHandler(IRemedialAssignmentCommandService remedialAssignmentCommandService)
        {
            _remedialAssignmentCommandService = remedialAssignmentCommandService;
        }

        public Task<RemedialAssignmentResponse> HandleAsync(CreateRemedialAssignmentCommand command, CancellationToken cancellationToken) =>
            _remedialAssignmentCommandService.CreateAsync(command.ClassroomId, command.Request, cancellationToken);
    }
}
