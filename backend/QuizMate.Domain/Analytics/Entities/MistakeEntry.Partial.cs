using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Analytics.Entities
{
    public partial class MistakeEntry
    {
        public static MistakeEntry Create(int studentId
            , int quizId
            , int questionId
            , int? topicId
            , CognitiveLevel cognitiveLevel
            , DateTime now)
        {
            if (studentId <= 0 || quizId <= 0 || questionId <= 0)
            {
                throw new BadRequestException("Valid student, quiz, and question IDs are required.");
            }

            return new MistakeEntry
            {
                StudentId = studentId,
                QuizId = quizId,
                QuestionId = questionId,
                TopicId = topicId,
                CognitiveLevel = cognitiveLevel,
                WrongCount = 1,
                ConsecutiveCorrectCount = 0,
                IsResolved = false,
                LastWrongAt = now,
                ResolvedAt = null,
            };
        }

        public bool CheckPracticeAnswer(QuizMate.Domain.Quizzes.Grading.SubmittedAnswerInput answer)
        {
            if (answer.QuestionId != QuestionId) throw new BadRequestException("Question mismatch.");
            return QuizMate.Domain.Quizzes.Grading.QuestionGrader.Grade(Question, answer).IsCorrect;
        }

        public void RecordWrong(DateTime now)
        {
            WrongCount++;
            ConsecutiveCorrectCount = 0;
            IsResolved = false;
            LastWrongAt = now;
            ResolvedAt = null;
        }

        public void RecordCorrect(DateTime now)
        {
            ConsecutiveCorrectCount++;
            if (ConsecutiveCorrectCount >= 1)
            {
                IsResolved = true;
                ResolvedAt = now;
            }
        }
    }
}
