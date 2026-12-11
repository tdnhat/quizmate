using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Quizzes.Validation
{
    internal interface IQuestionValidator
    {
        IReadOnlyCollection<QuestionType> SupportedTypes { get; }

        IEnumerable<(string Field, string Message)> Validate(IReadOnlyList<AnswerDraft> answers);
    }
}
