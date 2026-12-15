using QuizMate.Application.Abstractions;
using QuizMate.Domain.Enums;
using QuizMate.Domain.QuestionBank.Entities;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Application.Analytics.Commands.GeneratedQuizzes
{
    internal sealed record ActiveSubject(int Id
        , string Name
        , int GradeId
        , int CurriculumId
        , EducationStage EducationStage);

    /// <summary>Builds the private published quizzes behind smart practice and remedial assignments.</summary>
    internal interface IGeneratedQuizBuilder : IFeatureService
    {
        /// <summary>The subject with its grade and curriculum; throws when it is missing or inactive.</summary>
        Task<ActiveSubject> GetActiveSubjectAsync(int subjectId, CancellationToken cancellationToken);

        /// <summary>Question drafts copied from bank items, in the order of <paramref name="bankIds"/>.</summary>
        Task<List<QuestionDraft>> LoadBankDraftsAsync(IQueryable<QuestionBankItem> query
            , IReadOnlyList<int> bankIds
            , CancellationToken cancellationToken);

        /// <summary>Creates and publishes a private quiz; returns the quiz and its published copy.</summary>
        Task<(Quiz Quiz, Quiz Publication)> CreatePublishedAsync(int ownerId
            , string title
            , string description
            , ActiveSubject subject
            , int? primaryTopicId
            , IReadOnlyCollection<QuestionDraft> drafts
            , CancellationToken cancellationToken);
    }
}
