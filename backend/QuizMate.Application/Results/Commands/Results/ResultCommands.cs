using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Contracts.Results.Responses;

namespace QuizMate.Application.Results.Commands.Results
{
    public record SubmitResultCommand(SubmitResultRequest Request) : ICommand<int>;

    internal sealed class SubmitResultCommandHandler
        : ICommandHandler<SubmitResultCommand, int>
    {
        private readonly IResultCommandService _resultCommandService;

        public SubmitResultCommandHandler(IResultCommandService resultCommandService)
        {
            _resultCommandService = resultCommandService;
        }

        public Task<int> HandleAsync(SubmitResultCommand command, CancellationToken cancellationToken) =>
            _resultCommandService.SubmitAsync(command.Request, cancellationToken);
    }

    public record AbortResultSubmissionCommand(Guid ClientSubmissionId) : ICommand<ResultSubmissionStatusResponse>;

    internal sealed class AbortResultSubmissionCommandHandler
        : ICommandHandler<AbortResultSubmissionCommand, ResultSubmissionStatusResponse>
    {
        private readonly IResultCommandService _resultCommandService;

        public AbortResultSubmissionCommandHandler(IResultCommandService resultCommandService)
        {
            _resultCommandService = resultCommandService;
        }

        public Task<ResultSubmissionStatusResponse> HandleAsync(AbortResultSubmissionCommand command, CancellationToken cancellationToken) =>
            _resultCommandService.AbortSubmissionAsync(command.ClientSubmissionId, cancellationToken);
    }

    public record UpdateResultFeedbackCommand(int ResultId, UpdateResultFeedbackRequest Request) : ICommand<UpdateResultFeedbackResponse>;

    internal sealed class UpdateResultFeedbackCommandHandler
        : ICommandHandler<UpdateResultFeedbackCommand, UpdateResultFeedbackResponse>
    {
        private readonly IResultCommandService _resultCommandService;

        public UpdateResultFeedbackCommandHandler(IResultCommandService resultCommandService)
        {
            _resultCommandService = resultCommandService;
        }

        public Task<UpdateResultFeedbackResponse> HandleAsync(UpdateResultFeedbackCommand command, CancellationToken cancellationToken) =>
            _resultCommandService.UpdateFeedbackAsync(command.ResultId, command.Request, cancellationToken);
    }
}
