using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.Quizzes.Preparation
{
    internal interface ITakeQuizQuestionPreparer
    {
        IReadOnlyCollection<QuestionType> SupportedTypes { get; }

        void Prepare(TakeQuizQuestionResponse question, int callerId);
    }
}
