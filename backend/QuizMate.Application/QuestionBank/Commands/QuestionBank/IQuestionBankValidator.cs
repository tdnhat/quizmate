using QuizMate.Application.Abstractions;

namespace QuizMate.Application.QuestionBank.Commands.QuestionBank
{
    internal interface IQuestionBankValidator : IFeatureService
    {
        void EnsureTeacherOrAdmin();

        Task EnsureSubjectIsActiveAsync(int subjectId, CancellationToken cancellationToken);

        Task EnsureTopicValidAsync(int subjectId, int? topicId, int ownerId, CancellationToken cancellationToken);
    }
}
