using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizImages.Responses;

namespace QuizMate.Application.Quizzes.Commands.QuizImages
{
    public record UploadQuizImageCommand(FileUpload? File) : ICommand<ThumbnailResponse>;

    public record DestroyQuizImageCommand(string PublicId) : ICommand;

    internal sealed class UploadQuizImageCommandHandler : ICommandHandler<UploadQuizImageCommand, ThumbnailResponse>
    {
        private readonly IQuizImageCommandService _quizImageCommandService;

        public UploadQuizImageCommandHandler(IQuizImageCommandService quizImageCommandService)
        {
            _quizImageCommandService = quizImageCommandService;
        }

        public Task<ThumbnailResponse> HandleAsync(UploadQuizImageCommand command, CancellationToken cancellationToken) =>
            _quizImageCommandService.UploadAsync(command.File, cancellationToken);
    }

    internal sealed class DestroyQuizImageCommandHandler : ICommandHandler<DestroyQuizImageCommand, Unit>
    {
        private readonly IQuizImageCommandService _quizImageCommandService;

        public DestroyQuizImageCommandHandler(IQuizImageCommandService quizImageCommandService)
        {
            _quizImageCommandService = quizImageCommandService;
        }

        public async Task<Unit> HandleAsync(DestroyQuizImageCommand command, CancellationToken cancellationToken)
        {
            await _quizImageCommandService.DestroyAsync(command.PublicId, cancellationToken);
            return Unit.Value;
        }
    }
}
