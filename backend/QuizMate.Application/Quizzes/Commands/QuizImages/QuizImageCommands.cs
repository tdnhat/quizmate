using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizImages.Responses;

namespace QuizMate.Application.Quizzes.Commands.QuizImages
{
    /// <summary>Stores a quiz thumbnail or question image and returns its URL.</summary>
    public record UploadQuizImageCommand(FileUpload? File) : ICommand<ThumbnailResponse>;

    /// <summary>Deletes a stored quiz thumbnail or question image.</summary>
    public record DestroyQuizImageCommand(string PublicId) : ICommand;

    internal sealed class UploadQuizImageCommandHandler : ICommandHandler<UploadQuizImageCommand, ThumbnailResponse>
    {
        private readonly IQuizImageCommandService _service;

        public UploadQuizImageCommandHandler(IQuizImageCommandService service)
        {
            _service = service;
        }

        public Task<ThumbnailResponse> HandleAsync(UploadQuizImageCommand command, CancellationToken cancellationToken) =>
            _service.UploadAsync(command.File, cancellationToken);
    }

    internal sealed class DestroyQuizImageCommandHandler : ICommandHandler<DestroyQuizImageCommand, Unit>
    {
        private readonly IQuizImageCommandService _service;

        public DestroyQuizImageCommandHandler(IQuizImageCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(DestroyQuizImageCommand command, CancellationToken cancellationToken)
        {
            await _service.DestroyAsync(command.PublicId, cancellationToken);
            return Unit.Value;
        }
    }
}
