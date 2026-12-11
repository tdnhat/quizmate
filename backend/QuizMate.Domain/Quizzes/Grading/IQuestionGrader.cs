using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Quizzes.Grading
{
    internal interface IQuestionGrader
    {
        IReadOnlyCollection<QuestionType> SupportedTypes { get; }

        QuestionGradeOutcome Grade(Question question
            , SubmittedAnswerInput input
            , QuestionGradingConfig config);
    }
}
