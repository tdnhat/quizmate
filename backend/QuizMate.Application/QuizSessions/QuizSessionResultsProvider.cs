using Microsoft.EntityFrameworkCore;
using QuizMate.Contracts.QuizSessions.Responses;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.QuizSessions.Repositories;

namespace QuizMate.Application.QuizSessions
{
    internal sealed class QuizSessionResultsProvider : IQuizSessionResultsProvider
    {
        private readonly IQuizSessionRepository quizSessionRepo;

        public QuizSessionResultsProvider(IQuizSessionRepository quizSessionRepo)
        {
            _quizSessionRepo = quizSessionRepo;
        }

        /// <summary>Rank ties favor the participant who joined earlier. The host is excluded.</summary>
        public async Task<QuizSessionResultResponse> GetAsync(int sessionId, CancellationToken cancellationToken)
        {
            var session = await _quizSessionRepo.GetQuery()
                .AsNoTracking()
                .Where(session => session.Id == sessionId)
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
