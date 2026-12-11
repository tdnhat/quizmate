using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.Quizzes.Preparation
{
    internal sealed class OrderingTakeQuizQuestionPreparer : ITakeQuizQuestionPreparer
    {
        public IReadOnlyCollection<QuestionType> SupportedTypes => [QuestionType.Ordering];

        public void Prepare(TakeQuizQuestionResponse question, int callerId) =>
            TakeQuizShuffle.Apply(question.Answers, question.Id, callerId);
    }
}
