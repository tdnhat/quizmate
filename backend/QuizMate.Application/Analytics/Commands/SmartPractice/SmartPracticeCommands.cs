using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Analytics.Requests;
using QuizMate.Contracts.Analytics.Responses;

namespace QuizMate.Application.Analytics.Commands.SmartPractice
{
    public record CreateSmartPracticeCommand(CreateSmartPracticeRequest Request) : ICommand<SmartPracticeResponse>;

    internal sealed class CreateSmartPracticeCommandHandler
        : ICommandHandler<CreateSmartPracticeCommand, SmartPracticeResponse>
    {
        private readonly ISmartPracticeCommandService _smartPracticeCommandService;

        public CreateSmartPracticeCommandHandler(ISmartPracticeCommandService smartPracticeCommandService)
        {
            _smartPracticeCommandService = smartPracticeCommandService;
        }

        public Task<SmartPracticeResponse> HandleAsync(CreateSmartPracticeCommand command, CancellationToken cancellationToken) =>
            _smartPracticeCommandService.CreateAsync(command.Request, cancellationToken);
    }
}
