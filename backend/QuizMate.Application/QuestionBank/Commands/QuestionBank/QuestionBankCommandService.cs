using QuizMate.Application.Abstractions;
using QuizMate.Application.Quizzes;
using QuizMate.Application.Quizzes.Commands.QuizImages;
using QuizMate.Application.Quizzes.Policies;
using QuizMate.Contracts.QuestionBank.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Common;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.QuestionBank.Entities;
using QuizMate.Domain.QuestionBank.Repositories;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.QuestionBank.Commands.QuestionBank
{
    internal sealed class QuestionBankCommandService : IQuestionBankCommandService
    {
        private readonly IQuestionBankRepository _questionBankRepo;
        private readonly IQuizRepository _quizRepo;
        private readonly IQuizPermissionChecker _quizPermissionChecker;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly IQuizImageCleaner _quizImageCleaner;
        private readonly TimeProvider _timeProvider;
        private readonly IQuestionBankValidator _validator;

        public QuestionBankCommandService(IQuestionBankRepository questionBankRepo
            , IQuizRepository quizRepo
            , IQuizPermissionChecker quizPermissionChecker
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , IQuizImageCleaner quizImageCleaner
            , TimeProvider timeProvider
            , IQuestionBankValidator validator)
        {
            _questionBankRepo = questionBankRepo;
            _quizRepo = quizRepo;
            _quizPermissionChecker = quizPermissionChecker;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _quizImageCleaner = quizImageCleaner;
            _timeProvider = timeProvider;
            _validator = validator;
        }

        private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

        public async Task<int> CreateAsync(CreateQuestionBankItemRequest request, CancellationToken cancellationToken)
        {
            _validator.EnsureTeacherOrAdmin();
            var ownerId = _currentUser.Id;
            await _validator.EnsureSubjectIsActiveAsync(request.SubjectId, cancellationToken);
            await _validator.EnsureTopicValidAsync(request.SubjectId, request.TopicId, ownerId, cancellationToken);

            var answers = request.Answers.Select(ToAnswerDraft).ToList();
            var bankItem = QuestionBankItem.Create(ownerId
                , request.IsPublic
                , request.SubjectId
                , request.TopicId
                , request.CognitiveLevel
                , request.QuestionType
                , request.ContentFormat
                , request.Text
                , request.Points
                , request.TimeLimitSeconds
                , request.ImageUrl
                , request.AudioUrl
                , request.Explanation
                , request.GradingConfig
                , request.Tags
                , answers);

            _questionBankRepo.Add(bankItem);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return bankItem.Id;
        }

        public async Task<int> UpdateAsync(int id, UpdateQuestionBankItemRequest request, CancellationToken cancellationToken)
        {
            _validator.EnsureTeacherOrAdmin();
            var bankItem = await _questionBankRepo.GetWithAnswersAsync(id, cancellationToken)
                ?? throw new NotFoundException("Question bank item not found.");

            EnsureCanManage(bankItem);
            if (request.ExpectedVersion.HasValue && bankItem.Version != request.ExpectedVersion.Value)
            {
                throw new ConflictException("The question bank item changed after you loaded it.");
            }

            await _validator.EnsureSubjectIsActiveAsync(request.SubjectId, cancellationToken);
            await _validator.EnsureTopicValidAsync(request.SubjectId, request.TopicId, bankItem.OwnerId, cancellationToken);

            var previousImageUrl = bankItem.ImageUrl;
            var answers = request.Answers.Select(ToAnswerDraft).ToList();
            bankItem.Update(request.IsPublic
                , request.SubjectId
                , request.TopicId
                , request.CognitiveLevel
                , request.QuestionType
                , request.ContentFormat
                , request.Text
                , request.Points
                , request.TimeLimitSeconds
                , request.ImageUrl
                , request.AudioUrl
                , request.Explanation
                , request.GradingConfig
                , request.Tags
                , answers);

            await _unitOfWork.SaveChangesAsync(cancellationToken);
            if (!string.Equals(previousImageUrl, bankItem.ImageUrl, StringComparison.Ordinal))
            {
                // The cleanup job keeps the image when a quiz or another bank item still uses it.
                await _quizImageCleaner.DeleteUnusedAsync([previousImageUrl], cancellationToken);
            }
            return bankItem.Id;
        }

        public async Task DeleteAsync(int id, CancellationToken cancellationToken)
        {
            _validator.EnsureTeacherOrAdmin();
            var bankItem = await _questionBankRepo.GetAsync(candidate => candidate.Id == id, cancellationToken)
                ?? throw new NotFoundException("Question bank item not found.");

            EnsureCanManage(bankItem);
            _questionBankRepo.Remove(bankItem);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _quizImageCleaner.DeleteUnusedAsync([bankItem.ImageUrl], cancellationToken);
        }

        public async Task<SaveQuizDraftResponse> ImportIntoQuizDraftAsync(int quizId
            , ImportFromBankRequest request
            , CancellationToken cancellationToken)
        {
            _validator.EnsureTeacherOrAdmin();
            var quiz = await _quizRepo.GetWithQuestionsAsync(quizId, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissionChecker.EnsureCanManage(quiz);

            if (request.ExpectedDraftVersion.HasValue && quiz.Version != request.ExpectedDraftVersion.Value)
            {
                throw new ConflictException(QuizPublishDefaults.StaleDraftMessage);
            }

            var requestedIds = request.QuestionBankItemIds.Distinct().ToList();
            var query = _questionBankRepo.GetScopedQuery(QuestionBankScope.All, _currentUser.Id, _currentUser.IsAdmin);
            var bankItems = await _questionBankRepo.GetListWithAnswersAsync(query, requestedIds, cancellationToken);
            var accessibleById = bankItems.ToDictionary(bankItem => bankItem.Id);

            if (accessibleById.Count != requestedIds.Count)
            {
                throw new NotFoundException("One or more requested question bank items were not found.");
            }

            if (accessibleById.Values.Any(bankItem => bankItem.SubjectId != quiz.SubjectId))
            {
                throw new BadRequestException("Question bank items must belong to the same subject as the quiz.");
            }

            var drafts = requestedIds
                .Select(itemId => accessibleById[itemId].ToQuestionDraft())
                .ToList();

            quiz.AppendQuestions(drafts, Now);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return new SaveQuizDraftResponse
            {
                Id = quiz.Id,
                DraftVersion = quiz.Version,
                Status = quiz.Status.ToString(),
                PublishedId = quiz.PublishedId,
                HasUnpublishedChanges = quiz.HasUnpublishedChanges,
                Questions = quiz.Questions.OrderBy(question => question.Index)
                    .Select(question => new SaveQuizDraftResponse.DraftQuestionResponse
                    {
                        Id = question.Id,
                        AnswerIds = question.Answers.OrderBy(answer => answer.Index).Select(answer => answer.Id).ToList(),
                    }).ToList(),
            };
        }

        private void EnsureCanManage(QuestionBankItem bankItem)
        {
            if (_currentUser.IsAdmin || bankItem.IsOwnedBy(_currentUser.Id))
            {
                return;
            }

            if (!bankItem.IsPublic)
            {
                throw new NotFoundException("Question bank item not found.");
            }

            throw new ForbiddenException("Only the owner or an administrator can modify this question bank item.");
        }

        private static AnswerDraft ToAnswerDraft(QuestionBankAnswerRequest answer) =>
            new(null, answer.Text, answer.IsCorrect, answer.Explanation, answer.MatchText, answer.OrderIndex);
    }
}
