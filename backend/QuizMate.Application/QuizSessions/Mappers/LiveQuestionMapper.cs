using QuizMate.Application.Quizzes.Preparation;
using QuizMate.Contracts.QuizSessions.Responses;
using QuizMate.Domain.Enums;
using QuizMate.Domain.QuizSessions.Entities;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Application.QuizSessions.Mappers
{
    internal static class LiveQuestionMapper
    {
        // Shuffles are seeded by the session, so the host and every participant see the same order.
        public static LiveQuestionResponse Map(Question question, int index, int sessionId, int? remainingSeconds = null)
        {
            var timeLimitSeconds = QuizSessionParticipant.GetAnswerTimeLimitSeconds(question);
            var response = new LiveQuestionResponse
            {
                QuestionIndex = index,
                QuestionId = question.Id,
                Text = question.Text,
                QuestionType = question.QuestionType.ToString(),
                ContentFormat = question.ContentFormat.ToString(),
                ImageUrl = question.ImageUrl,
                AudioUrl = question.AudioUrl,
                TimeLimitSeconds = timeLimitSeconds,
                RemainingSeconds = Math.Clamp(remainingSeconds ?? timeLimitSeconds, 0, timeLimitSeconds),
                // A fill-in-the-blank question's answer rows are its accepted answers, so participants get none.
                Answers = question.QuestionType == QuestionType.FillInTheBlank
                    ? []
                    : question.Answers
                        .OrderBy(answer => answer.Index)
                        .Select(answer => new LiveAnswerResponse { Id = answer.Id, Text = answer.Text })
                        .ToList(),
                MatchOptions = question.QuestionType == QuestionType.Matching
                    ? question.Answers
                        .Where(answer => answer.MatchText != null)
                        .OrderBy(answer => answer.MatchText)
                        .Select(answer => answer.MatchText!)
                        .ToList()
                    : [],
            };

            if (question.QuestionType == QuestionType.Ordering)
            {
                TakeQuizShuffle.Apply(response.Answers, question.Id, sessionId);
            }
            else if (question.QuestionType == QuestionType.Matching)
            {
                TakeQuizShuffle.Apply(response.MatchOptions, question.Id, sessionId);
            }

            return response;
        }
    }
}
