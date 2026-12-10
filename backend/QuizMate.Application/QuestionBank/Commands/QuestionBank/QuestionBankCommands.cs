using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuestionBank.Requests;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.QuestionBank.Commands.QuestionBank
{
    public record CreateQuestionBankItemCommand(CreateQuestionBankItemRequest Request) : ICommand<int>;

    internal sealed class CreateQuestionBankItemCommandHandler
        : ICommandHandler<CreateQuestionBankItemCommand, int>
    {
        private readonly IQuestionBankCommandService _service;

        public CreateQuestionBankItemCommandHandler(IQuestionBankCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(CreateQuestionBankItemCommand command, CancellationToken cancellationToken) =>
            _service.CreateAsync(command.Request, cancellationToken);
    }

    public record UpdateQuestionBankItemCommand(int Id, UpdateQuestionBankItemRequest Request) : ICommand<int>;

    internal sealed class UpdateQuestionBankItemCommandHandler
        : ICommandHandler<UpdateQuestionBankItemCommand, int>
    {
        private readonly IQuestionBankCommandService _service;

        public UpdateQuestionBankItemCommandHandler(IQuestionBankCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(UpdateQuestionBankItemCommand command, CancellationToken cancellationToken) =>
            _service.UpdateAsync(command.Id, command.Request, cancellationToken);
    }

    public record DeleteQuestionBankItemCommand(int Id) : ICommand;

    internal sealed class DeleteQuestionBankItemCommandHandler
        : ICommandHandler<DeleteQuestionBankItemCommand, Unit>
    {
        private readonly IQuestionBankCommandService _service;

        public DeleteQuestionBankItemCommandHandler(IQuestionBankCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(DeleteQuestionBankItemCommand command, CancellationToken cancellationToken)
        {
            await _service.DeleteAsync(command.Id, cancellationToken);
            return Unit.Value;
        }
    }

    public record ImportFromBankCommand(int QuizId, ImportFromBankRequest Request) : ICommand<SaveQuizDraftResponse>;

    internal sealed class ImportFromBankCommandHandler
        : ICommandHandler<ImportFromBankCommand, SaveQuizDraftResponse>
    {
        private readonly IQuestionBankCommandService _service;

        public ImportFromBankCommandHandler(IQuestionBankCommandService service)
        {
            _service = service;
        }

        public Task<SaveQuizDraftResponse> HandleAsync(ImportFromBankCommand command, CancellationToken cancellationToken) =>
            _service.ImportIntoQuizDraftAsync(command.QuizId, command.Request, cancellationToken);
    }

    public record GenerateQuizFromMatrixCommand(GenerateQuizFromMatrixRequest Request) : ICommand<int>;

    internal sealed class GenerateQuizFromMatrixCommandHandler
        : ICommandHandler<GenerateQuizFromMatrixCommand, int>
    {
        private readonly IQuestionBankCommandService _service;

        public GenerateQuizFromMatrixCommandHandler(IQuestionBankCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(GenerateQuizFromMatrixCommand command, CancellationToken cancellationToken) =>
            _service.GenerateQuizFromMatrixAsync(command.Request, cancellationToken);
    }
}
