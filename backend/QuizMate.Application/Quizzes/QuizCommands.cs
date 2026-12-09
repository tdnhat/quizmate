using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Quiz;
using QuizMate.Domain.Entities;

namespace QuizMate.Application.Quizzes
{
    public record CreateQuizCommand(CreateQuizRequestDto Request) : ICommand<QuizResponse>;

    public record UpdateQuizCommand(int Id, UpdateQuizRequestDto Request) : ICommand<QuizResponse>;

    public record DeleteQuizCommand(int Id) : ICommand;

    /// <summary>
    /// Generates a draft quiz with the AI service without saving it. The response is the draft entity
    /// as the frontend reads it today; Phase 4 replaces it with a draft DTO.
    /// </summary>
    public record GenerateAiQuizCommand(GenerateAiQuizRequestDto Request) : ICommand<GeneratedQuizDraftResponse>;

    internal sealed class CreateQuizHandler : ICommandHandler<CreateQuizCommand, QuizResponse>
    {
        private readonly IQuizService _service;

        public CreateQuizHandler(IQuizService service)
        {
            _service = service;
        }

        public Task<QuizResponse> HandleAsync(CreateQuizCommand command, CancellationToken cancellationToken) =>
            _service.CreateAsync(command.Request, cancellationToken);
    }

    internal sealed class UpdateQuizHandler : ICommandHandler<UpdateQuizCommand, QuizResponse>
    {
        private readonly IQuizService _service;

        public UpdateQuizHandler(IQuizService service)
        {
            _service = service;
        }

        public Task<QuizResponse> HandleAsync(UpdateQuizCommand command, CancellationToken cancellationToken) =>
            _service.UpdateAsync(command.Id, command.Request, cancellationToken);
    }

    internal sealed class DeleteQuizHandler : ICommandHandler<DeleteQuizCommand, Unit>
    {
        private readonly IQuizService _service;

        public DeleteQuizHandler(IQuizService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(DeleteQuizCommand command, CancellationToken cancellationToken)
        {
            await _service.DeleteAsync(command.Id, cancellationToken);
            return Unit.Value;
        }
    }

    internal sealed class GenerateAiQuizHandler : ICommandHandler<GenerateAiQuizCommand, GeneratedQuizDraftResponse>
    {
        private readonly IQuizService _service;

        public GenerateAiQuizHandler(IQuizService service)
        {
            _service = service;
        }

        public Task<GeneratedQuizDraftResponse> HandleAsync(GenerateAiQuizCommand command, CancellationToken cancellationToken) =>
            _service.GenerateAsync(command.Request, cancellationToken);
    }
}
