using QuizMate.Application.Abstractions;
using QuizMate.Application.Analytics.Commands.GeneratedQuizzes;
using QuizMate.Application.Assignments;
using QuizMate.Contracts.Analytics.Requests;
using QuizMate.Contracts.Analytics.Responses;
using QuizMate.Domain.Analytics.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.QuestionBank.Repositories;
using QuizMate.Domain.QuestionBank.Entities;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Application.Analytics.Commands.SmartPractice
{
    internal sealed class SmartPracticeCommandService : ISmartPracticeCommandService
    {
        private const int FocusTopicCount = 3;

        private readonly IStudentTopicMasteryRepository _studentTopicMasteryRepo;
        private readonly IMistakeEntryRepository _mistakeEntryRepo;
        private readonly IQuestionBankRepository _questionBankRepo;
        private readonly IGeneratedQuizBuilder _generatedQuizBuilder;
        private readonly IUnrevealedExamProvider _unrevealedExamProvider;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;

        public SmartPracticeCommandService(IStudentTopicMasteryRepository studentTopicMasteryRepo
            , IMistakeEntryRepository mistakeEntryRepo
            , IQuestionBankRepository questionBankRepo
            , IGeneratedQuizBuilder generatedQuizBuilder
            , IUnrevealedExamProvider unrevealedExamProvider
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , TimeProvider timeProvider)
        {
            _studentTopicMasteryRepo = studentTopicMasteryRepo;
            _mistakeEntryRepo = mistakeEntryRepo;
            _questionBankRepo = questionBankRepo;
            _generatedQuizBuilder = generatedQuizBuilder;
            _unrevealedExamProvider = unrevealedExamProvider;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
        }

        public Task<SmartPracticeResponse> CreateAsync(CreateSmartPracticeRequest request
            , CancellationToken cancellationToken)
        {
            if (!_currentUser.IsAuthenticated)
            {
                throw new UnauthorizedException("Authentication is required.");
            }

            var studentId = _currentUser.Id;
            return _unitOfWork.ExecuteTransactionAsync(async token =>
            {
                var subject = await _generatedQuizBuilder.GetActiveSubjectAsync(request.SubjectId, token);
                var questionCount = request.QuestionCount;

                var mistakeDrafts = new List<QuestionDraft>();
                if (request.PrioritizeMistakes)
                {
                    // Practising a hidden exam's mistakes would tell the student which of their answers were wrong.
                    var hiddenQuizIds = await _unrevealedExamProvider.GetQuizIdsAsync(studentId, token);
                    var mistakes = await _mistakeEntryRepo.GetTopUnresolvedForSubjectAsync(studentId
                        , subject.Id
                        , hiddenQuizIds
                        , questionCount
                        , token);

                    mistakeDrafts = mistakes
                        .Select(entry => entry.Question.ToNewQuestionDraft())
                        .ToList();
                }

                var focusTopicIds = await _studentTopicMasteryRepo.GetWeakestTopicIdsAsync(studentId
                    , subject.Id
                    , FocusTopicCount
                    , token);

                // Mistakes fill at most half the quiz up front; the question bank fills the rest,
                // and leftover mistakes top up whatever the bank cannot supply.
                var mistakeQuota = request.PrioritizeMistakes
                    ? Math.Min(mistakeDrafts.Count, (questionCount + 1) / 2)
                    : 0;
                var publicItems = _questionBankRepo.GetScopedQuery(QuestionBankScope.Public, studentId, false)
                    .Where(item => item.SubjectId == subject.Id);
                var bankIds = await PickPublicBankItemIdsAsync(publicItems
                    , focusTopicIds
                    , questionCount - mistakeQuota
                    , token);
                var mistakeCount = Math.Min(mistakeDrafts.Count, questionCount - bankIds.Count);

                var drafts = mistakeDrafts.Take(mistakeCount)
                    .Concat(await _generatedQuizBuilder.LoadBankDraftsAsync(publicItems, bankIds, token))
                    .ToList();
                if (drafts.Count == 0)
                {
                    throw new BadRequestException("Not enough questions to build a smart practice for this subject yet.");
                }

                var date = _timeProvider.GetUtcNow().UtcDateTime.ToString("yyyy-MM-dd");
                var isVietnamese = string.Equals(_currentUser.Locale, "vi", StringComparison.OrdinalIgnoreCase);
                var subjectName = isVietnamese ? LocalizeSubjectName(subject.Name) : subject.Name;
                var title = isVietnamese
                    ? $"Luyện tập thông minh: {subjectName} ({date})"
                    : $"Smart practice: {subjectName} ({date})";
                var description = isVietnamese
                    ? "Được tạo từ các chủ đề cần cải thiện và sổ tay lỗi sai của bạn."
                    : "Generated from your weak topics and mistake notebook.";
                var (quiz, publication) = await _generatedQuizBuilder.CreatePublishedAsync(studentId
                    , title
                    , description
                    , subject
                    , focusTopicIds.Count > 0 ? focusTopicIds[0] : null
                    , drafts
                    , token);

                return new SmartPracticeResponse
                {
                    QuizId = quiz.Id,
                    PublishedId = publication.Id,
                    QuestionCount = drafts.Count,
                    FromMistakesCount = mistakeCount,
                    FromQuestionBankCount = bankIds.Count,
                    FocusTopicIds = focusTopicIds,
                };
            }, cancellationToken: cancellationToken);
        }

        /// <summary>Public bank items of the weak topics first, then of the rest of the subject.</summary>
        private async Task<List<int>> PickPublicBankItemIdsAsync(IQueryable<QuestionBankItem> publicItems
            , IReadOnlyCollection<int> focusTopicIds
            , int count
            , CancellationToken cancellationToken)
        {
            if (count <= 0)
            {
                return [];
            }

            var picked = new List<int>();
            if (focusTopicIds.Count > 0)
            {
                var focus = publicItems.Where(item => item.TopicId.HasValue && focusTopicIds.Contains(item.TopicId.Value));
                picked.AddRange(await _questionBankRepo.SampleIdsAsync(focus, count, cancellationToken));
            }

            if (picked.Count < count)
            {
                var remaining = picked.Count == 0 ? publicItems : publicItems.Where(item => !picked.Contains(item.Id));
                picked.AddRange(await _questionBankRepo.SampleIdsAsync(remaining, count - picked.Count, cancellationToken));
            }

            return picked;
        }

        private static string LocalizeSubjectName(string name) => name.Trim() switch
        {
            "Mathematics" => "Toán",
            "English" => "Tiếng Anh",
            _ => name,
        };
    }
}
