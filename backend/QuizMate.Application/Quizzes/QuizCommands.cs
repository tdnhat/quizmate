using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Quiz;
using QuizMate.Domain.Entities;

namespace QuizMate.Application.Quizzes
{
    public record CreateQuizCommand(CreateQuizRequestDto Request) : ICommand<QuizResponse>;

    public record UpdateQuizCommand(int Id, UpdateQuizRequestDto Request) : ICommand<QuizResponse>;

    public record DeleteQuizCommand(int Id) : ICommand;

    /// <summary>Stores a quiz thumbnail or question image and returns its URL.</summary>
    public record UploadQuizImageCommand(FileUpload? File) : ICommand<ThumbnailResponse>;

    /// <summary>Deletes a stored quiz thumbnail or question image.</summary>
    public record DestroyQuizImageCommand(string PublicId) : ICommand;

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

    internal sealed class UploadQuizImageHandler : ICommandHandler<UploadQuizImageCommand, ThumbnailResponse>
    {
        private readonly IQuizService _service;

        public UploadQuizImageHandler(IQuizService service)
        {
            _service = service;
        }

        public Task<ThumbnailResponse> HandleAsync(UploadQuizImageCommand command, CancellationToken cancellationToken) =>
            _service.UploadImageAsync(command.File, cancellationToken);
    }

    internal sealed class DestroyQuizImageHandler : ICommandHandler<DestroyQuizImageCommand, Unit>
    {
        private readonly IQuizService _service;

        public DestroyQuizImageHandler(IQuizService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(DestroyQuizImageCommand command, CancellationToken cancellationToken)
        {
            await _service.DestroyImageAsync(command.PublicId, cancellationToken);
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
