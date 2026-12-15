using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Common;
using QuizMate.Application.Quizzes;
using QuizMate.Application.Quizzes.Commands.QuizImages;
using QuizMate.Application.Quizzes.Policies;
using QuizMate.Contracts.QuestionBank.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Common;
using QuizMate.Domain.Constants;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Enums;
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
        private readonly ICurriculumRepository _curriculumRepo;
        private readonly IGradeRepository _gradeRepo;
        private readonly ISubjectRepository _subjectRepo;
        private readonly ITopicRepository _topicRepo;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly IQuizImageCleaner _quizImageCleaner;
        private readonly TimeProvider _timeProvider;

        public QuestionBankCommandService(IQuestionBankRepository questionBankRepo
            , IQuizRepository quizRepo
            , IQuizPermissionChecker quizPermissionChecker
            , ICurriculumRepository curriculumRepo
            , IGradeRepository gradeRepo
            , ISubjectRepository subjectRepo
            , ITopicRepository topicRepo
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , IQuizImageCleaner quizImageCleaner
            , TimeProvider timeProvider)
        {
            _questionBankRepo = questionBankRepo;
            _quizRepo = quizRepo;
            _quizPermissionChecker = quizPermissionChecker;
            _curriculumRepo = curriculumRepo;
            _gradeRepo = gradeRepo;
            _subjectRepo = subjectRepo;
            _topicRepo = topicRepo;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _quizImageCleaner = quizImageCleaner;
            _timeProvider = timeProvider;
        }

        private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

        public async Task<int> CreateAsync(CreateQuestionBankItemRequest request, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var ownerId = _currentUser.Id;
            await EnsureSubjectIsActiveAsync(request.SubjectId, cancellationToken);
            await EnsureTopicValidAsync(request.SubjectId, request.TopicId, ownerId, cancellationToken);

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
            EnsureTeacherOrAdmin();
            var bankItem = await _questionBankRepo.GetWithAnswersAsync(id, cancellationToken)
                ?? throw new NotFoundException("Question bank item not found.");

            EnsureCanManage(bankItem);
            if (request.ExpectedVersion.HasValue && bankItem.Version != request.ExpectedVersion.Value)
            {
                throw new ConflictException("The question bank item changed after you loaded it.");
            }

            await EnsureSubjectIsActiveAsync(request.SubjectId, cancellationToken);
            await EnsureTopicValidAsync(request.SubjectId, request.TopicId, bankItem.OwnerId, cancellationToken);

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
            EnsureTeacherOrAdmin();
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
            EnsureTeacherOrAdmin();
            var quiz = await _quizRepo.GetWithQuestionsAsync(quizId, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissionChecker.EnsureCanManage(quiz);

            if (request.ExpectedDraftVersion.HasValue && quiz.Version != request.ExpectedDraftVersion.Value)
            {
                throw new ConflictException(QuizPublishDefaults.StaleDraftMessage);
            }

            var requestedIds = request.QuestionBankItemIds.Distinct().ToList();
            var bankItems = await _questionBankRepo.GetListWithAnswersAsync(requestedIds, cancellationToken);

            var callerId = _currentUser.Id;
            var isAdmin = _currentUser.IsAdmin;
            var accessibleById = bankItems
                .Where(bankItem => bankItem.IsPublic || isAdmin || bankItem.IsOwnedBy(callerId))
                .ToDictionary(bankItem => bankItem.Id);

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

        public async Task<int> GenerateQuizFromMatrixAsync(GenerateQuizFromMatrixRequest request
            , CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var ownerId = _currentUser.Id;
            await EnsureSubjectIsActiveAsync(request.SubjectId, cancellationToken);
            await EnsureTopicValidAsync(request.SubjectId, request.PrimaryTopicId, ownerId, cancellationToken);

            if (request.CurriculumId.HasValue && !await _curriculumRepo.ExistsAsync(request.CurriculumId.Value, cancellationToken))
            {
                throw new NotFoundException("Curriculum not found.");
            }

            if (request.GradeId.HasValue && !await _gradeRepo.ExistsAsync(request.GradeId.Value, cancellationToken))
            {
                throw new NotFoundException("Grade not found.");
            }

            var baseQuery = _questionBankRepo.GetQuery(bankItem => bankItem.SubjectId == request.SubjectId);
            baseQuery = ApplyScopeFilter(baseQuery, request.Scope, ownerId, _currentUser.IsAdmin);

            var selectedIds = new HashSet<int>();
            var pickedItemIds = new List<int>();

            foreach (var rule in request.Rules)
            {
                var ruleQuery = baseQuery;
                if (rule.TopicId.HasValue)
                {
                    var topicId = rule.TopicId.Value;
                    ruleQuery = ruleQuery.Where(bankItem => bankItem.TopicId == topicId);
                }

                if (rule.CognitiveLevel.HasValue)
                {
                    var level = rule.CognitiveLevel.Value;
                    ruleQuery = ruleQuery.Where(bankItem => bankItem.CognitiveLevel == level);
                }

                if (rule.QuestionType.HasValue)
                {
                    var type = rule.QuestionType.Value;
                    ruleQuery = ruleQuery.Where(bankItem => bankItem.QuestionType == type);
                }

                var candidateIds = await ruleQuery
                    .Where(bankItem => !selectedIds.Contains(bankItem.Id))
                    .Select(bankItem => bankItem.Id)
                    .ToListAsync(cancellationToken);

                if (candidateIds.Count < rule.Count)
                {
                    throw new BadRequestException(
                        $"Not enough matching questions in the question bank (requested {rule.Count}, found {candidateIds.Count}).");
                }

                ShuffleInPlace(candidateIds);
                var chosen = candidateIds.Take(rule.Count).ToList();
                foreach (var chosenId in chosen)
                {
                    selectedIds.Add(chosenId);
                    pickedItemIds.Add(chosenId);
                }
            }

            var loadedItems = await _questionBankRepo.GetListWithAnswersAsync(pickedItemIds, cancellationToken);
            var itemsById = loadedItems.ToDictionary(bankItem => bankItem.Id);
            var questionDrafts = pickedItemIds
                .Select(itemId => itemsById[itemId].ToQuestionDraft())
                .ToList();

            var difficulty = EnumValues.Parse<QuizDifficulty>(request.Difficulty, "A quiz difficulty");
            var details = new QuizDetails(request.Title
                , request.Description
                , request.EducationStage
                , request.CurriculumId
                , request.GradeId
                , request.SubjectId
                , request.PrimaryTopicId
                , null
                , request.TimeMinutes
                , difficulty
                , request.PassingScore
                , request.IsPublic
                , []);

            var quiz = Quiz.Create(ownerId, details, questionDrafts);

            _quizRepo.Add(quiz);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return quiz.Id;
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

        private async Task EnsureSubjectIsActiveAsync(int subjectId, CancellationToken cancellationToken)
        {
            var subject = await _subjectRepo.FindByIdAsync(subjectId, cancellationToken)
                ?? throw new NotFoundException("Subject not found.");
            if (!subject.IsActive)
            {
                throw new BadRequestException("Selected subject is inactive.");
            }
        }

        private async Task EnsureTopicValidAsync(int subjectId
            , int? topicId
            , int ownerId
            , CancellationToken cancellationToken)
        {
            if (!topicId.HasValue)
            {
                return;
            }

            var topic = await _topicRepo.FindByIdAsync(topicId.Value, cancellationToken)
                ?? throw new NotFoundException("Topic not found.");

            if (!topic.IsActive)
            {
                throw new BadRequestException("Selected topic is inactive.");
            }

            if (topic.SubjectId != subjectId)
            {
                throw new BadRequestException("Topic does not belong to the selected subject.");
            }

            if (!topic.IsOfficial && !_currentUser.IsAdmin && topic.OwnerId != ownerId)
            {
                throw new ForbiddenException("You cannot use another teacher's custom topic.");
            }
        }

        private void EnsureTeacherOrAdmin()
        {
            if (!_currentUser.IsAuthenticated)
            {
                throw new UnauthorizedException("Authentication is required.");
            }

            if (!_currentUser.IsAdmin && !_currentUser.IsInRole(RoleNames.Teacher))
            {
                throw new ForbiddenException("Only teachers or administrators can use the question bank.");
            }
        }

        private static IQueryable<QuestionBankItem> ApplyScopeFilter(IQueryable<QuestionBankItem> query
            , string scope
            , int callerId
            , bool isAdmin) =>
            scope?.ToLowerInvariant() switch
            {
                "mine" => query.Where(bankItem => bankItem.OwnerId == callerId),
                "public" => query.Where(bankItem => bankItem.IsPublic),
                _ => isAdmin ? query : query.Where(bankItem => bankItem.IsPublic || bankItem.OwnerId == callerId),
            };

        private static AnswerDraft ToAnswerDraft(QuestionBankAnswerRequest answer) =>
            new(null, answer.Text, answer.IsCorrect, answer.Explanation, answer.MatchText, answer.OrderIndex);

        private static void ShuffleInPlace<T>(IList<T> list)
        {
            for (var index = list.Count - 1; index > 0; index--)
            {
                var swapIndex = Random.Shared.Next(index + 1);
                (list[index], list[swapIndex]) = (list[swapIndex], list[index]);
            }
        }
    }
}
