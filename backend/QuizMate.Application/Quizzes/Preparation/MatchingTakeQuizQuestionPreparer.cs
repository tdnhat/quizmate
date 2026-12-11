using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.Quizzes.Preparation
{
    internal sealed class MatchingTakeQuizQuestionPreparer : ITakeQuizQuestionPreparer
    {
        public IReadOnlyCollection<QuestionType> SupportedTypes => [QuestionType.Matching];

        public void Prepare(TakeQuizQuestionResponse question, int callerId) =>
            TakeQuizShuffle.Apply(question.MatchOptions, question.Id, callerId);
    }
}
