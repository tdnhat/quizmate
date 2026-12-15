using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Caching;
using QuizMate.Application.Common;
using QuizMate.Application.Interfaces;
using QuizMate.Contracts.QuizImages.Responses;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Commands.QuizImages
{
    internal sealed class QuizImageCommandService : IQuizImageCommandService
    {
        private readonly IImageStorage _imageStorage;
        private readonly IQuizRepository _quizRepo;
        private readonly ICurrentUser _currentUser;
        private readonly IRateLimitService _rateLimitService;

        public QuizImageCommandService(IImageStorage imageStorage
            , IQuizRepository quizRepo
            , ICurrentUser currentUser
            , IRateLimitService rateLimitService)
        {
            _imageStorage = imageStorage;
            _quizRepo = quizRepo;
            _currentUser = currentUser;
            _rateLimitService = rateLimitService;
        }

        public async Task<ThumbnailResponse> UploadAsync(FileUpload? file, CancellationToken cancellationToken)
        {
            if (file == null || file.Length == 0)
            {
                throw new BadRequestException("No file uploaded");
            }
            if (!ImageFileValidator.IsWithinSizeLimit(file))
            {
                throw new BadRequestException(ImageFileValidator.TooLargeMessage);
            }
            if (!await ImageFileValidator.IsSupportedImageAsync(file, cancellationToken))
            {
                throw new BadRequestException("Quiz image must be a JPG, PNG, GIF, or WebP image with a matching file extension.");
            }
            // Count only uploads that reach storage, so a rejected file does not use up the allowance.
            await _rateLimitService.HitAsync(RateLimitPolicy.ImageUpload, _currentUser.Id.ToString(), cancellationToken);

            return new ThumbnailResponse
            {
                ThumbnailUrl = await _imageStorage.UploadQuizThumbnailAsync(file, cancellationToken),
            };
        }

        public async Task DestroyAsync(string publicId, CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(publicId) || publicId.Contains('/'))
            {
                throw new ForbiddenException("The image id is invalid.");
            }
            if (!_currentUser.IsAdmin && await _quizRepo.IsImageUsedByOtherUserAsync(publicId, _currentUser.Id, cancellationToken))
            {
                throw new ForbiddenException("The image is used by another user's quiz.");
            }

            if (await _quizRepo.IsImageUsedByPublishedCopyOrBankItemAsync(publicId, cancellationToken))
            {
                throw new ConflictException("The image is used by a published quiz version or a question bank item.");
            }

            await _imageStorage.DestroyThumbnailAsync(publicId, cancellationToken);
        }
    }
}
