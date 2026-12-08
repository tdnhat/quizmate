using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Quiz;
using QuizMate.Domain.Entities;

namespace QuizMate.Application.Quizzes
{
    public record CreateQuizCommand(CreateQuizRequestDto Request) : ICommand<QuizDto>;

    public record UpdateQuizCommand(int Id, UpdateQuizRequestDto Request) : ICommand<QuizDto>;

    public record DeleteQuizCommand(int Id) : ICommand;

    /// <summary>Stores a quiz thumbnail or question image and returns its URL.</summary>
    public record UploadQuizImageCommand(IFormFile? File) : ICommand<ThumbnailResponseDto>;

    /// <summary>Deletes a stored quiz thumbnail or question image.</summary>
    public record DestroyQuizImageCommand(string PublicId) : ICommand;

    /// <summary>
    /// Generates a draft quiz with the AI service without saving it. The response is the draft entity
    /// as the frontend reads it today; Phase 4 replaces it with a draft DTO.
    /// </summary>
    public record GenerateAiQuizCommand(GenerateAiQuizRequestDto Request) : ICommand<GeneratedQuizDraftResponse>;

    internal sealed class CreateQuizHandler(QuizService service) : ICommandHandler<CreateQuizCommand, QuizDto>
    {
        public Task<QuizDto> HandleAsync(CreateQuizCommand command, CancellationToken cancellationToken) =>
            service.CreateAsync(command.Request, cancellationToken);
    }

    internal sealed class UpdateQuizHandler(QuizService service) : ICommandHandler<UpdateQuizCommand, QuizDto>
    {
        public Task<QuizDto> HandleAsync(UpdateQuizCommand command, CancellationToken cancellationToken) =>
            service.UpdateAsync(command.Id, command.Request, cancellationToken);
    }

    internal sealed class DeleteQuizHandler(QuizService service) : ICommandHandler<DeleteQuizCommand, Unit>
    {
        public async Task<Unit> HandleAsync(DeleteQuizCommand command, CancellationToken cancellationToken)
        {
            await service.DeleteAsync(command.Id, cancellationToken);
            return Unit.Value;
        }
    }

    internal sealed class UploadQuizImageHandler(QuizService service) : ICommandHandler<UploadQuizImageCommand, ThumbnailResponseDto>
    {
        public Task<ThumbnailResponseDto> HandleAsync(UploadQuizImageCommand command, CancellationToken cancellationToken) =>
            service.UploadImageAsync(command.File);
    }

    internal sealed class DestroyQuizImageHandler(QuizService service) : ICommandHandler<DestroyQuizImageCommand, Unit>
    {
        public async Task<Unit> HandleAsync(DestroyQuizImageCommand command, CancellationToken cancellationToken)
        {
            await service.DestroyImageAsync(command.PublicId, cancellationToken);
            return Unit.Value;
        }
    }

    internal sealed class GenerateAiQuizHandler(QuizService service) : ICommandHandler<GenerateAiQuizCommand, GeneratedQuizDraftResponse>
    {
        public Task<GeneratedQuizDraftResponse> HandleAsync(GenerateAiQuizCommand command, CancellationToken cancellationToken) =>
            service.GenerateAsync(command.Request);
    }
}
