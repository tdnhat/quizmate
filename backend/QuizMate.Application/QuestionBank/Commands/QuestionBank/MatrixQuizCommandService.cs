using QuizMate.Application.Abstractions;
using QuizMate.Application.Common;
using QuizMate.Contracts.QuestionBank.Requests;
using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.QuestionBank.Repositories;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.QuestionBank.Commands.QuestionBank
{
    internal sealed class MatrixQuizCommandService : IMatrixQuizCommandService
    {
        private readonly IQuestionBankRepository _questionBankRepo;
        private readonly IQuizRepository _quizRepo;
        private readonly ICurriculumRepository _curriculumRepo;
        private readonly IGradeRepository _gradeRepo;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly IQuestionBankValidator _validator;

        public MatrixQuizCommandService(IQuestionBankRepository questionBankRepo
            , IQuizRepository quizRepo
            , ICurriculumRepository curriculumRepo
            , IGradeRepository gradeRepo
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , IQuestionBankValidator validator)
        {
            _questionBankRepo = questionBankRepo;
            _quizRepo = quizRepo;
            _curriculumRepo = curriculumRepo;
            _gradeRepo = gradeRepo;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _validator = validator;
        }

        public async Task<int> GenerateQuizFromMatrixAsync(GenerateQuizFromMatrixRequest request
            , CancellationToken cancellationToken)
        {
            _validator.EnsureTeacherOrAdmin();
            var ownerId = _currentUser.Id;
            await _validator.EnsureSubjectIsActiveAsync(request.SubjectId, cancellationToken);
            await _validator.EnsureTopicValidAsync(request.SubjectId, request.PrimaryTopicId, ownerId, cancellationToken);

            if (request.CurriculumId.HasValue && !await _curriculumRepo.ExistsAsync(request.CurriculumId.Value, cancellationToken))
            {
                throw new NotFoundException("Curriculum not found.");
            }

            if (request.GradeId.HasValue && !await _gradeRepo.ExistsAsync(request.GradeId.Value, cancellationToken))
            {
                throw new NotFoundException("Grade not found.");
            }

            var scope = QuestionBankScopes.Parse(request.Scope, QuestionBankScope.All);
            var baseQuery = _questionBankRepo.GetScopedQuery(scope, ownerId, _currentUser.IsAdmin)
                .Where(item => item.SubjectId == request.SubjectId);

            var pickedItemIds = new List<int>();

            for (var ruleIndex = 0; ruleIndex < request.Rules.Count; ruleIndex++)
            {
                var rule = request.Rules[ruleIndex];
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

                if (pickedItemIds.Count > 0)
                {
                    ruleQuery = ruleQuery.Where(item => !pickedItemIds.Contains(item.Id));
                }

                var candidateIds = await _questionBankRepo.SampleIdsAsync(ruleQuery, rule.Count, cancellationToken);
                if (candidateIds.Count < rule.Count)
                {
                    throw new MatrixShortageException(ruleIndex, rule.Count, candidateIds.Count);
                }

                pickedItemIds.AddRange(candidateIds);
            }

            var loadedItems = await _questionBankRepo.GetListWithAnswersAsync(baseQuery, pickedItemIds, cancellationToken);
            if (loadedItems.Count != pickedItemIds.Count)
            {
                throw new NotFoundException("One or more requested question bank items were not found.");
            }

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
    }
}
