using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.QuizSessions.Responses;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.QuizSessions.Repositories;

namespace QuizMate.Application.QuizSessions.Queries.QuizSessionReports
{
    internal sealed class QuizSessionReportQueryService : IQuizSessionReportQueryService
    {
        private readonly IQuizSessionRepository _quizSessionRepo;
        private readonly ICurrentUser _currentUser;

        public QuizSessionReportQueryService(IQuizSessionRepository quizSessionRepo, ICurrentUser currentUser)
        {
            _quizSessionRepo = quizSessionRepo;
            _currentUser = currentUser;
        }

        public async Task<QuizSessionReportResponse> GetByIdAsync(int id, CancellationToken cancellationToken)
        {
            var sessionQuery = _quizSessionRepo.GetQuery().AsNoTracking().Where(candidate => candidate.Id == id);
            var session = await sessionQuery
                    .Select(candidate => new
                    {
                        candidate.Id,
                        candidate.QuizId,
                        candidate.PublishedId,
                        candidate.Publication.Title,
                        candidate.HostId,
                        candidate.Status,
                        candidate.StartedAt,
                        candidate.EndedAt,
                        candidate.CurrentQuestionIndex,
                        TotalQuestionCount = candidate.Publication.Questions.Count,
                    })
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Session not found");

            if (session.HostId != _currentUser.Id)
            {
                throw new ForbiddenException("Only the host can view the session report.");
            }

            var questions = await sessionQuery
                .SelectMany(candidate => candidate.Publication.Questions)
                .OrderBy(question => question.Index)
                .ThenBy(question => question.Id)
                .Take(Math.Clamp(session.CurrentQuestionIndex + 1, 0, session.TotalQuestionCount))
                .Select(question => new QuizSessionQuestionReportResponse
                {
                    QuestionId = question.Id,
                    Index = question.Index,
                    Text = question.Text,
                    Answers = question.Answers
                        .OrderBy(answer => answer.Index)
                        .ThenBy(answer => answer.Id)
                        .Select(answer => new QuizSessionAnswerBreakdownResponse
                        {
                            AnswerId = answer.Id,
                            Index = answer.Index,
                            Text = answer.Text,
                            IsCorrect = answer.IsCorrect,
                        })
                        .ToList(),
                })
                .ToListAsync(cancellationToken);

            var participants = sessionQuery
                .SelectMany(candidate => candidate.Participants)
                .Where(participant => participant.UserId == null || participant.UserId != session.HostId);
            var totalParticipants = await participants.CountAsync(cancellationToken);
            var completedParticipants = 0;

            if (questions.Count > 0 && totalParticipants > 0)
            {
                var questionIds = questions.Select(question => question.QuestionId).ToArray();
                var submittedAnswers = participants
                    .SelectMany(participant => participant.Answers)
                    .Where(answer => questionIds.Contains(answer.QuestionId));

                // The unique answer index allows one submitted answer per participant and question.
                var completedParticipantIds = submittedAnswers
                    .GroupBy(answer => answer.ParticipantId)
                    .Where(group => group.Count() == questionIds.Length)
                    .Select(group => group.Key);

                // Read both totals from the same statement while participants are still answering.
                var selections = await submittedAnswers
                    .GroupBy(answer => new { answer.QuestionId, answer.AnswerId, answer.IsCorrect })
                    .Select(group => new SelectionCount(group.Key.QuestionId
                        , group.Key.AnswerId
                        , group.Key.IsCorrect
                        , group.Count()
                        , completedParticipantIds.Count()))
                    .ToListAsync(cancellationToken);
                completedParticipants = selections.FirstOrDefault()?.CompletedParticipants ?? 0;
                var selectionsByQuestion = selections.ToLookup(selection => selection.QuestionId);

                foreach (var question in questions)
                {
                    ApplySelectionCounts(question, selectionsByQuestion[question.QuestionId], totalParticipants);
                }
            }

            return new QuizSessionReportResponse
            {
                SessionId = session.Id,
                QuizId = session.QuizId,
                PublishedId = session.PublishedId,
                QuizTitle = session.Title,
                Status = session.Status.ToString(),
                StartedAt = session.StartedAt,
                CompletedAt = session.EndedAt,
                TotalParticipants = totalParticipants,
                CompletedParticipants = completedParticipants,
                TotalQuestionCount = session.TotalQuestionCount,
                OpenedQuestionCount = questions.Count,
                Questions = questions,
            };
        }

        private static void ApplySelectionCounts(QuizSessionQuestionReportResponse question
            , IEnumerable<SelectionCount> selections
            , int totalParticipants)
        {
            var countsByAnswer = new Dictionary<int, int>();
            foreach (var selection in selections)
            {
                countsByAnswer[selection.AnswerId] = countsByAnswer.GetValueOrDefault(selection.AnswerId) + selection.Count;
                if (selection.IsCorrect)
                {
                    question.CorrectCount += selection.Count;
                }
                else
                {
                    question.IncorrectCount += selection.Count;
                }
            }

            question.UnansweredCount = Math.Max(0, totalParticipants - question.CorrectCount - question.IncorrectCount);
            foreach (var answer in question.Answers)
            {
                answer.SelectionCount = countsByAnswer.GetValueOrDefault(answer.AnswerId);
            }

            question.MostCommonWrongAnswer = question.Answers
                .Where(answer => !answer.IsCorrect && answer.SelectionCount > 0)
                .OrderByDescending(answer => answer.SelectionCount)
                .ThenBy(answer => answer.Index)
                .ThenBy(answer => answer.AnswerId)
                .Select(answer => new QuizSessionWrongAnswerResponse
                {
                    AnswerId = answer.AnswerId,
                    Index = answer.Index,
                    Text = answer.Text,
                    SelectionCount = answer.SelectionCount,
                })
                .FirstOrDefault();
        }

        private sealed record SelectionCount(int QuestionId, int AnswerId, bool IsCorrect, int Count, int CompletedParticipants);
    }
}
