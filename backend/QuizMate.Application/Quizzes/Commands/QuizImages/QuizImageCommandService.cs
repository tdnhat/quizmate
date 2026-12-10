using QuizMate.Application.Abstractions;
using QuizMate.Application.Common;
using QuizMate.Application.Interfaces;
using QuizMate.Contracts.QuizImages.Responses;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Commands.QuizImages
{
    internal sealed class QuizImageCommandService : IQuizImageCommandService
    {
        private readonly IImageStorage _imageStorage;
        private readonly IQuizRepository _quizRepository;
        private readonly ICurrentUser _currentUser;

        public QuizImageCommandService(IImageStorage imageStorage
            , IQuizRepository quizRepository
            , ICurrentUser currentUser)
        {
            _imageStorage = imageStorage;
            _quizRepository = quizRepository;
            _currentUser = currentUser;
        }

        public async Task<ThumbnailResponse> UploadAsync(FileUpload? file, CancellationToken cancellationToken)
        {
            if (file == null || file.Length == 0)
            {
                throw new BadRequestException("No file uploaded");
            }
            if (!await ImageFileValidator.IsSupportedImageAsync(file, cancellationToken))
            {
                throw new BadRequestException("Quiz image must be a JPG, PNG, GIF, or WebP image with a matching file extension.");
            }

            return new ThumbnailResponse
            {
                ThumbnailUrl = await _imageStorage.UploadQuizThumbnailAsync(file, cancellationToken),
            };
        }

        /// <summary>
        /// Deletes a stored quiz image unless another user's quiz uses it (admins may delete any) or a published copy
        /// still shows it.
        /// </summary>
        public async Task DestroyAsync(string publicId, CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(publicId) || publicId.Contains('/'))
            {
                throw new ForbiddenException("The image id is invalid.");
            }
            if (!_currentUser.IsAdmin && await _quizRepository.IsImageUsedByOtherUserAsync(publicId, _currentUser.Id, cancellationToken))
            {
                throw new ForbiddenException("The image is used by another user's quiz.");
            }

            if (await _quizRepository.IsImageUsedByPublishedCopyAsync(publicId, cancellationToken))
            {
                throw new ConflictException("The image is used by a published quiz version.");
            }

            await _imageStorage.DestroyThumbnailAsync(publicId, cancellationToken);
        }
    }
}
