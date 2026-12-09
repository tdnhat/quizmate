using Microsoft.EntityFrameworkCore;
using QuizMate.Contracts.QuizSessions.Responses;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.QuizSessions.Repositories;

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
                .Select(QuizSessionResultResponse.GetSelection())
                .FirstOrDefaultAsync(cancellationToken) ?? throw new NotFoundException("Session not found");

            for (var index = 0; index < session.Participants.Count; index++)
            {
                session.Participants[index].Rank = index + 1;
            }

            session.TotalParticipants = session.Participants.Count;
            session.TopParticipants = session.Participants.Take(QuizSessionResultResponse.TopParticipantCount).ToList();
            return session;
        }
    }
}
