using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizSessions.Responses;

namespace QuizMate.Application.QuizSessions.Commands.QuizSessions
{
    public record CreateQuizSessionCommand(int QuizId, int? ClassroomId = null) : ICommand<int>;

    public record EndQuizSessionCommand(int SessionId) : ICommand;

    public record StartQuizSessionCommand(int SessionId) : ICommand;

    public record NextQuestionCommand(int SessionId) : ICommand;

    public record EndLiveQuizSessionCommand(int SessionId) : ICommand;

    public record SubscribeQuizSessionHostCommand(int SessionId) : ICommand<SubscribeQuizSessionHostResponse>;

    internal sealed class CreateQuizSessionCommandHandler : ICommandHandler<CreateQuizSessionCommand, int>
    {
        private readonly IQuizSessionCommandService _quizSessionCommandService;

        public CreateQuizSessionCommandHandler(IQuizSessionCommandService quizSessionCommandService)
        {
            _quizSessionCommandService = quizSessionCommandService;
        }

        public Task<int> HandleAsync(CreateQuizSessionCommand command, CancellationToken cancellationToken) =>
            _quizSessionCommandService.CreateAsync(command.QuizId, command.ClassroomId, cancellationToken);
    }

    internal sealed class EndQuizSessionCommandHandler : ICommandHandler<EndQuizSessionCommand, Unit>
    {
        private readonly IQuizSessionCommandService _quizSessionCommandService;

        public EndQuizSessionCommandHandler(IQuizSessionCommandService quizSessionCommandService)
        {
            _quizSessionCommandService = quizSessionCommandService;
        }

        public async Task<Unit> HandleAsync(EndQuizSessionCommand command, CancellationToken cancellationToken)
        {
            await _quizSessionCommandService.EndAsync(command.SessionId, cancellationToken);
            return Unit.Value;
        }
    }

    internal sealed class StartQuizSessionCommandHandler : ICommandHandler<StartQuizSessionCommand, Unit>
    {
        private readonly IQuizSessionCommandService _quizSessionCommandService;

        public StartQuizSessionCommandHandler(IQuizSessionCommandService quizSessionCommandService)
        {
            _quizSessionCommandService = quizSessionCommandService;
        }

        public async Task<Unit> HandleAsync(StartQuizSessionCommand command, CancellationToken cancellationToken)
        {
            await _quizSessionCommandService.StartAsync(command.SessionId, cancellationToken);
            return Unit.Value;
        }
    }

    internal sealed class NextQuestionCommandHandler : ICommandHandler<NextQuestionCommand, Unit>
    {
        private readonly IQuizSessionCommandService _quizSessionCommandService;

        public NextQuestionCommandHandler(IQuizSessionCommandService quizSessionCommandService)
        {
            _quizSessionCommandService = quizSessionCommandService;
        }

        public async Task<Unit> HandleAsync(NextQuestionCommand command, CancellationToken cancellationToken)
        {
            await _quizSessionCommandService.NextQuestionAsync(command.SessionId, cancellationToken);
            return Unit.Value;
        }
    }

    internal sealed class EndLiveQuizSessionCommandHandler : ICommandHandler<EndLiveQuizSessionCommand, Unit>
    {
        private readonly IQuizSessionCommandService _quizSessionCommandService;

        public EndLiveQuizSessionCommandHandler(IQuizSessionCommandService quizSessionCommandService)
        {
            _quizSessionCommandService = quizSessionCommandService;
        }

        public async Task<Unit> HandleAsync(EndLiveQuizSessionCommand command, CancellationToken cancellationToken)
        {
            await _quizSessionCommandService.EndLiveAsync(command.SessionId, cancellationToken);
            return Unit.Value;
        }
    }

    internal sealed class SubscribeQuizSessionHostCommandHandler : ICommandHandler<SubscribeQuizSessionHostCommand, SubscribeQuizSessionHostResponse>
    {
        private readonly IQuizSessionCommandService _quizSessionCommandService;

        public SubscribeQuizSessionHostCommandHandler(IQuizSessionCommandService quizSessionCommandService)
        {
            _quizSessionCommandService = quizSessionCommandService;
        }

        public Task<SubscribeQuizSessionHostResponse> HandleAsync(SubscribeQuizSessionHostCommand command, CancellationToken cancellationToken) =>
            _quizSessionCommandService.SubscribeHostAsync(command.SessionId, cancellationToken);
    }
}
