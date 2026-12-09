using Microsoft.EntityFrameworkCore;
using QuizMate.Contracts.QuizSession;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.QuizSessions.Queries.QuizSessions
{
    internal sealed class QuizSessionResultsReader : IQuizSessionResultsReader
    {
        private readonly IQuizSessionRepository _sessions;

        public QuizSessionResultsReader(IQuizSessionRepository sessions)
        {
            _sessions = sessions;
        }

        /// <summary>Players ranked by score, then by who joined first. The host is not a player.</summary>
        public async Task<QuizSessionResultResponse> GetAsync(int sessionId, CancellationToken cancellationToken)
        {
            var session = await _sessions.GetQuery()
                .AsNoTracking()
                .Where(s => s.Id == sessionId)
                .Select(s => new
                {
                    s.Id,
                    s.QuizId,
                    QuizTitle = s.Quiz.Title,
                    s.Status,
                    s.StartedAt,
                    s.EndedAt,
                    Participants = s.Participants.Where(p => p.UserId != s.HostId).Select(p => new
                    {
                        p.UserId,
                        Username = p.User.UserName,
                        p.Score,
                        p.IsActive,
                        p.JoinedAt,
                    }).ToList(),
                })
                .FirstOrDefaultAsync(cancellationToken) ?? throw new NotFoundException("Session not found");

            var participants = session.Participants
                .OrderByDescending(p => p.Score)
                .ThenBy(p => p.JoinedAt)
                .Select((p, index) => new ParticipantResultDto
                {
                    UserId = p.UserId,
                    Username = p.Username ?? string.Empty,
                    Score = p.Score,
                    IsActive = p.IsActive,
                    Rank = index + 1,
                })
                .ToList();

            return new QuizSessionResultResponse
            {
                Id = session.Id,
                SessionId = session.Id,
                QuizId = session.QuizId,
                QuizTitle = session.QuizTitle,
                Status = session.Status,
                StartedAt = session.StartedAt,
                CompletedAt = session.EndedAt,
                TotalParticipants = participants.Count,
                Participants = participants,
                TopParticipants = participants.Take(QuizSessionResultResponse.TopParticipantCount).ToList(),
            };
        }
    }
}
