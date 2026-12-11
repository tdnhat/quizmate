using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuestionBank.Requests;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.QuestionBank.Commands.QuestionBank
{
    public record CreateQuestionBankItemCommand(CreateQuestionBankItemRequest Request) : ICommand<int>;

    internal sealed class CreateQuestionBankItemCommandHandler
        : ICommandHandler<CreateQuestionBankItemCommand, int>
    {
        private readonly IQuestionBankCommandService _questionBankCommandService;

        public CreateQuestionBankItemCommandHandler(IQuestionBankCommandService questionBankCommandService)
        {
            _questionBankCommandService = questionBankCommandService;
        }

        public Task<int> HandleAsync(CreateQuestionBankItemCommand command, CancellationToken cancellationToken) =>
            _questionBankCommandService.CreateAsync(command.Request, cancellationToken);
    }

    public record UpdateQuestionBankItemCommand(int Id, UpdateQuestionBankItemRequest Request) : ICommand<int>;

    internal sealed class UpdateQuestionBankItemCommandHandler
        : ICommandHandler<UpdateQuestionBankItemCommand, int>
    {
        private readonly IQuestionBankCommandService _questionBankCommandService;

        public UpdateQuestionBankItemCommandHandler(IQuestionBankCommandService questionBankCommandService)
        {
            _questionBankCommandService = questionBankCommandService;
        }

        public Task<int> HandleAsync(UpdateQuestionBankItemCommand command, CancellationToken cancellationToken) =>
            _questionBankCommandService.UpdateAsync(command.Id, command.Request, cancellationToken);
    }

    public record DeleteQuestionBankItemCommand(int Id) : ICommand;

    internal sealed class DeleteQuestionBankItemCommandHandler
        : ICommandHandler<DeleteQuestionBankItemCommand, Unit>
    {
        private readonly IQuestionBankCommandService _questionBankCommandService;

        public DeleteQuestionBankItemCommandHandler(IQuestionBankCommandService questionBankCommandService)
        {
            _questionBankCommandService = questionBankCommandService;
        }

        public async Task<Unit> HandleAsync(DeleteQuestionBankItemCommand command, CancellationToken cancellationToken)
        {
            await _questionBankCommandService.DeleteAsync(command.Id, cancellationToken);
            return Unit.Value;
        }
    }

    public record ImportFromBankCommand(int QuizId, ImportFromBankRequest Request) : ICommand<SaveQuizDraftResponse>;

    internal sealed class ImportFromBankCommandHandler
        : ICommandHandler<ImportFromBankCommand, SaveQuizDraftResponse>
    {
        private readonly IQuestionBankCommandService _questionBankCommandService;

        public ImportFromBankCommandHandler(IQuestionBankCommandService questionBankCommandService)
        {
            _questionBankCommandService = questionBankCommandService;
        }

        public Task<SaveQuizDraftResponse> HandleAsync(ImportFromBankCommand command, CancellationToken cancellationToken) =>
            _questionBankCommandService.ImportIntoQuizDraftAsync(command.QuizId, command.Request, cancellationToken);
    }

    public record GenerateQuizFromMatrixCommand(GenerateQuizFromMatrixRequest Request) : ICommand<int>;

    internal sealed class GenerateQuizFromMatrixCommandHandler
        : ICommandHandler<GenerateQuizFromMatrixCommand, int>
    {
        private readonly IQuestionBankCommandService _questionBankCommandService;

        public GenerateQuizFromMatrixCommandHandler(IQuestionBankCommandService questionBankCommandService)
        {
            _questionBankCommandService = questionBankCommandService;
        }

        public Task<int> HandleAsync(GenerateQuizFromMatrixCommand command, CancellationToken cancellationToken) =>
            _questionBankCommandService.GenerateQuizFromMatrixAsync(command.Request, cancellationToken);
    }
}
