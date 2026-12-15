using QuizMate.Application.Quizzes.Preparation;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.Assignments.Queries.Assignments
{
    internal static class AssignmentQuizPreparer
    {
        public static void Prepare(TakeQuizResponse takeQuiz, int assignmentId, int callerId, bool shuffleAnswers, bool shuffleQuestions)
        {
            foreach (var question in takeQuiz.Questions)
            {
                if (!Enum.TryParse<QuestionType>(question.QuestionType, out var questionType))
                {
                    continue;
                }

                TakeQuizQuestionPreparerFactory.Find(questionType)?.Prepare(question, callerId);

                if (shuffleAnswers
                    && questionType is QuestionType.SingleChoice or QuestionType.MultipleChoice or QuestionType.TrueFalse)
                {
                    var answerSeed = unchecked(((assignmentId * 397) ^ question.Id) * 397 ^ callerId);
                    TakeQuizShuffle.Apply(question.Answers, answerSeed);
                }
            }

            if (shuffleQuestions)
            {
                TakeQuizShuffle.Apply(takeQuiz.Questions, unchecked((assignmentId * 397) ^ callerId));
            }
        }
    }
}
