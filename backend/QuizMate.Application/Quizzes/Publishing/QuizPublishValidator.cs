using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Quizzes.Policies;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Application.Quizzes.Publishing
{
    /// <summary>
    /// The one place that decides whether a quiz can be published: broken curriculum references plus the
    /// quiz's own <see cref="Quiz.GetPublishErrors"/>, all reported in one pass.
    /// </summary>
    internal interface IQuizPublishValidator : IFeatureService
    {
        /// <summary>Every publish error, quiz-level first, then by question position.</summary>
        Task<IReadOnlyList<QuizPublishError>> ValidateAsync(Quiz quiz, CancellationToken cancellationToken);

        /// <summary>Throws <see cref="QuizPublishValidationException"/> when <see cref="ValidateAsync"/> finds any error.</summary>
        Task EnsurePublishableAsync(Quiz quiz, CancellationToken cancellationToken);
    }

    internal sealed class QuizPublishValidator : IQuizPublishValidator
    {
        private const string InactiveCurriculumMessage = "Selected curriculum is inactive or no longer exists.";
        private const string InactiveGradeMessage = "Selected grade is inactive or no longer exists.";
        private const string InactiveTopicMessage = "Selected topic is inactive or no longer exists.";
        private const string TopicOutsideSubjectMessage = "Selected topic does not belong to the quiz's subject.";

        private readonly ISubjectRepository _subjectRepo;
        private readonly ICurriculumRepository _curriculumRepo;
        private readonly IGradeRepository _gradeRepo;
        private readonly ITopicRepository _topicRepo;

        public QuizPublishValidator(ISubjectRepository subjectRepo
            , ICurriculumRepository curriculumRepo
            , IGradeRepository gradeRepo
            , ITopicRepository topicRepo)
        {
            _subjectRepo = subjectRepo;
            _curriculumRepo = curriculumRepo;
            _gradeRepo = gradeRepo;
            _topicRepo = topicRepo;
        }

        public async Task EnsurePublishableAsync(Quiz quiz, CancellationToken cancellationToken)
        {
            var errors = await ValidateAsync(quiz, cancellationToken);
            if (errors.Count > 0)
            {
                throw new QuizPublishValidationException(errors);
            }
        }

        public async Task<IReadOnlyList<QuizPublishError>> ValidateAsync(Quiz quiz, CancellationToken cancellationToken)
        {
            var errors = new List<QuizPublishError>();
            errors.AddRange(await GetBrokenQuizReferencesAsync(quiz, cancellationToken));
            errors.AddRange(quiz.GetPublishErrors());
            errors.AddRange(await GetBrokenTopicReferencesAsync(quiz, cancellationToken));

            // OrderBy is stable: quiz-level errors keep their order (subject first), then questions by position.
            return errors.OrderBy(error => error.QuestionIndex ?? -1).ToList();
        }

        private async Task<List<QuizPublishError>> GetBrokenQuizReferencesAsync(Quiz quiz, CancellationToken cancellationToken)
        {
            var errors = new List<QuizPublishError>();

            if (!await _subjectRepo.ExistsActiveAsync(quiz.SubjectId, cancellationToken))
            {
                errors.Add(Broken(null, null, "subjectId", QuizPublishDefaults.InactiveSubjectMessage));
            }

            if (quiz.CurriculumId is { } curriculumId
                && !await _curriculumRepo.GetActiveQuery().AnyAsync(curriculum => curriculum.Id == curriculumId, cancellationToken))
            {
                errors.Add(Broken(null, null, "curriculumId", InactiveCurriculumMessage));
            }

            if (quiz.GradeId is { } gradeId
                && !await _gradeRepo.GetActiveQuery().AnyAsync(grade => grade.Id == gradeId, cancellationToken))
            {
                errors.Add(Broken(null, null, "gradeId", InactiveGradeMessage));
            }

            return errors;
        }

        // Primary topic and question topics are checked with one query.
        private async Task<List<QuizPublishError>> GetBrokenTopicReferencesAsync(Quiz quiz, CancellationToken cancellationToken)
        {
            var questions = quiz.Questions.OrderBy(question => question.Index).ToList();
            var topicIds = questions
                .Select(question => question.TopicId)
                .Append(quiz.PrimaryTopicId)
                .OfType<int>()
                .Distinct()
                .ToList();

            var errors = new List<QuizPublishError>();
            if (topicIds.Count == 0)
            {
                return errors;
            }

            var topics = await _topicRepo.GetQuery(topic => topicIds.Contains(topic.Id))
                .AsNoTracking()
                .Select(topic => new { topic.Id, topic.SubjectId, topic.IsActive })
                .ToDictionaryAsync(topic => topic.Id, cancellationToken);

            string? FindProblem(int topicId) =>
                !topics.TryGetValue(topicId, out var topic) || !topic.IsActive ? InactiveTopicMessage
                : topic.SubjectId != quiz.SubjectId ? TopicOutsideSubjectMessage
                : null;

            if (quiz.PrimaryTopicId is { } primaryTopicId && FindProblem(primaryTopicId) is { } primaryProblem)
            {
                errors.Add(Broken(null, null, "primaryTopicId", primaryProblem));
            }

            for (var index = 0; index < questions.Count; index++)
            {
                var question = questions[index];
                if (question.TopicId is { } topicId && FindProblem(topicId) is { } problem)
                {
                    errors.Add(Broken(index, question.Id > 0 ? question.Id : null, "topicId", problem));
                }
            }

            return errors;
        }

        private static QuizPublishError Broken(int? questionIndex, int? questionId, string field, string message) =>
            new(questionIndex, field, message, questionId, IsBroken: true);
    }
}
