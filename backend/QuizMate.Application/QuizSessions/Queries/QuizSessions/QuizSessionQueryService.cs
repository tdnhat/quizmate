using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.QuizSessions.Responses;
using QuizMate.Domain.QuizSessions.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.QuizSessions.Repositories;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.QuizSessions.Queries.QuizSessions
{
    internal sealed class QuizSessionQueryService : IQuizSessionQueryService
    {
        private readonly IQuizSessionRepository _sessions;
        private readonly IQuizSessionResultsReader _resultsReader;
        private readonly ICurrentUser _currentUser;

        public QuizSessionQueryService(IQuizSessionRepository sessions
            , IQuizSessionResultsReader resultsReader
            , ICurrentUser currentUser)
        {
            _sessions = sessions;
            _resultsReader = resultsReader;
            _currentUser = currentUser;
        }

        public async Task<QuizSessionDetailsResponse> GetByIdAsync(int id, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            var isAdmin = _currentUser.IsAdmin;
            return await _sessions.GetQuery()
                .AsNoTracking()
                .Where(s => s.Id == id && (s.Quiz.IsPublic || s.HostId == userId || s.Quiz.AppUserId == userId ||
                    isAdmin || s.Participants.Any(p => p.UserId == userId)))
                .Select(QuizSessionDetailsResponse.GetSelection())
                .FirstOrDefaultAsync(cancellationToken) ?? throw new NotFoundException("Session not found");
        }

        /// <summary>The invitation resolves only while the session still accepts players.</summary>
        public async Task<QuizSessionJoinInfoResponse> GetByJoinCodeAsync(string joinCode, CancellationToken cancellationToken)
        {
            var session = await _sessions.GetQuery()
                .AsNoTracking()
                .Where(s => s.JoinCode == joinCode)
                .Select(QuizSessionJoinInfoResponse.GetSelection())
                .FirstOrDefaultAsync(cancellationToken) ?? throw new NotFoundException("Session not found");

            if (session.Status is not (nameof(QuizSessionStatus.Waiting) or nameof(QuizSessionStatus.Active)))
            {
                throw new BadRequestException("This session is no longer accepting participants");
            }
            return session;
        }

        public Task<List<HostedQuizSessionResponse>> ListHostedAsync(CancellationToken cancellationToken)
        {
            var hostId = _currentUser.Id;
            return _sessions.GetQuery()
                .AsNoTracking()
                .Where(s => s.HostId == hostId)
                .OrderByDescending(s => s.CreatedAt)
                .Select(HostedQuizSessionResponse.GetSelection())
                .ToListAsync(cancellationToken);
        }

        public async Task<QuizSessionResultResponse> GetResultsAsync(int id, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            var access = await _sessions.GetQuery()
                    .AsNoTracking()
                    .Where(s => s.Id == id)
                    .Select(s => new { s.HostId, Joined = s.Participants.Any(p => p.UserId == userId) })
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Session not found");
            if (access.HostId != userId && !access.Joined)
            {
                throw new ForbiddenException("Only the host or participants can view the results");
            }
            return await _resultsReader.GetAsync(id, cancellationToken);
        }

        public async Task<QuizSessionReportResponse> GetReportAsync(int id, CancellationToken cancellationToken)
        {
            var session = await _sessions.GetQuery()
                    .AsNoTracking()
                    .Where(candidate => candidate.Id == id)
                    .Select(candidate => new ReportSessionHeader(
                        candidate.Id,
                        candidate.QuizId,
                        candidate.PublishedId,
                        candidate.Publication.Title,
                        candidate.HostId,
                        candidate.Status.ToString(),
                        candidate.StartedAt,
                        candidate.EndedAt,
                        candidate.CurrentQuestionIndex))
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Session not found");

            if (session.HostId != _currentUser.Id)
            {
                throw new ForbiddenException("Only the host can view the session report.");
            }

            var questions = await _sessions.GetQuery()
                .AsNoTracking()
                .Where(candidate => candidate.Id == id)
                .SelectMany(candidate => candidate.Publication.Questions)
                .OrderBy(question => question.Index)
                .ThenBy(question => question.Id)
                .Select(question => new ReportQuestion(
                    question.Id,
                    question.Index,
                    question.Text,
                    question.Answers
                        .OrderBy(answer => answer.Index)
                        .ThenBy(answer => answer.Id)
                        .Select(answer => new ReportAnswer(
                            answer.Id,
                            answer.Index,
                            answer.Text,
                            answer.IsCorrect))
                        .ToList()))
                .ToListAsync(cancellationToken);

            var openedQuestionCount = Math.Clamp(session.CurrentQuestionIndex + 1, 0, questions.Count);
            var openedQuestions = questions.Take(openedQuestionCount).ToList();

            var totalParticipants = await _sessions.GetQuery()
                .AsNoTracking()
                .Where(candidate => candidate.Id == id)
                .SelectMany(candidate => candidate.Participants)
                .CountAsync(participant => participant.UserId != session.HostId, cancellationToken);

            var submissions = new List<ReportSubmission>();
            if (openedQuestions.Count > 0 && totalParticipants > 0)
            {
                var openedQuestionIds = openedQuestions.Select(question => question.QuestionId).ToHashSet();
                submissions = await _sessions.GetQuery()
                    .AsNoTracking()
                    .Where(candidate => candidate.Id == id)
                    .SelectMany(candidate => candidate.Participants)
                    .Where(participant => participant.UserId != session.HostId)
                    .SelectMany(participant => participant.Answers)
                    .Where(answer => openedQuestionIds.Contains(answer.QuestionId))
                    .Select(answer => new ReportSubmission(
                        answer.ParticipantId,
                        answer.QuestionId,
                        answer.AnswerId,
                        answer.IsCorrect))
                    .ToListAsync(cancellationToken);
            }

            return BuildReport(session, questions.Count, openedQuestions, totalParticipants, submissions);
        }

        private static QuizSessionReportResponse BuildReport(
            ReportSessionHeader session,
            int totalQuestionCount,
            List<ReportQuestion> openedQuestions,
            int totalParticipants,
            List<ReportSubmission> submissions)
        {
            var completedParticipants = openedQuestions.Count == 0
                ? 0
                : submissions
                    .GroupBy(submission => submission.ParticipantId)
                    .Count(group => group.Select(submission => submission.QuestionId).Distinct().Count() == openedQuestions.Count);

            var submissionsByQuestion = submissions
                .GroupBy(submission => submission.QuestionId)
                .ToDictionary(group => group.Key, group => group.ToList());

            var questionReports = new List<QuizSessionQuestionReportResponse>(openedQuestions.Count);
            foreach (var question in openedQuestions)
            {
                var questionSubmissions = submissionsByQuestion.GetValueOrDefault(question.QuestionId) ?? [];
                var correctCount = questionSubmissions.Count(submission => submission.IsCorrect);
                var incorrectCount = questionSubmissions.Count - correctCount;
                var unansweredCount = Math.Max(0, totalParticipants - correctCount - incorrectCount);

                var selectionCounts = questionSubmissions
                    .GroupBy(submission => submission.AnswerId)
                    .ToDictionary(group => group.Key, group => group.Count());

                var answerBreakdowns = question.Answers
                    .Select(answer => new QuizSessionAnswerBreakdownResponse
                    {
                        AnswerId = answer.AnswerId,
                        Index = answer.Index,
                        Text = answer.Text,
                        IsCorrect = answer.IsCorrect,
                        SelectionCount = selectionCounts.GetValueOrDefault(answer.AnswerId),
                    })
                    .ToList();

                var mostCommonWrong = answerBreakdowns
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

                questionReports.Add(new QuizSessionQuestionReportResponse
                {
                    QuestionId = question.QuestionId,
                    Index = question.Index,
                    Text = question.Text,
                    CorrectCount = correctCount,
                    IncorrectCount = incorrectCount,
                    UnansweredCount = unansweredCount,
                    MostCommonWrongAnswer = mostCommonWrong,
                    Answers = answerBreakdowns,
                });
            }

            return new QuizSessionReportResponse
            {
                SessionId = session.Id,
                QuizId = session.QuizId,
                PublishedId = session.PublishedId,
                QuizTitle = session.QuizTitle,
                Status = session.Status,
                StartedAt = session.StartedAt,
                CompletedAt = session.EndedAt,
                TotalParticipants = totalParticipants,
                CompletedParticipants = completedParticipants,
                TotalQuestionCount = totalQuestionCount,
                OpenedQuestionCount = openedQuestions.Count,
                Questions = questionReports,
            };
        }

        private sealed record ReportSessionHeader(
            int Id,
            int QuizId,
            int PublishedId,
            string QuizTitle,
            int HostId,
            string Status,
            DateTime? StartedAt,
            DateTime? EndedAt,
            int CurrentQuestionIndex);

        private sealed record ReportQuestion(
            int QuestionId,
            int Index,
            string Text,
            List<ReportAnswer> Answers);

        private sealed record ReportAnswer(
            int AnswerId,
            int Index,
            string Text,
            bool IsCorrect);

        private sealed record ReportSubmission(
            int ParticipantId,
            int QuestionId,
            int AnswerId,
            bool IsCorrect);
    }
}
