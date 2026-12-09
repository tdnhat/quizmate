using QuizMate.Application.Abstractions;
using QuizMate.Application.Quizzes;
using QuizMate.Contracts.QuizSession;
using QuizMate.Domain.Common;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.QuizSessions
{
    /// <summary>
    /// Live quiz sessions. The host controls the session; players join and answer. Each method saves once and
    /// returns what the caller must broadcast, so notifications go out only after the commit.
    /// </summary>
    internal sealed class QuizSessionService(
        IQuizSessionRepository sessions,
        IQuizRepository quizzes,
        IUnitOfWork unitOfWork,
        ICurrentUser currentUser,
        TimeProvider timeProvider) : IFeatureService
    {
        private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

        public async Task<QuizSessionCreatedDto> CreateAsync(int quizId, CancellationToken cancellationToken)
        {
            var hostId = currentUser.Id;
            var quizTitle = await quizzes.FindByIdAsync(quizId, q => q.Title, cancellationToken, QuizAccess.CanRead(currentUser))
                ?? throw NotFoundException.For(nameof(Quiz), quizId);

            var session = QuizSession.Create(quizId, hostId);
            sessions.Add(session);
            await unitOfWork.SaveChangesAsync(cancellationToken);

            return new QuizSessionCreatedDto
            {
                Id = session.Id,
                QuizId = session.QuizId,
                QuizTitle = quizTitle,
                HostId = session.HostId,
                HostName = currentUser.UserName,
                JoinCode = session.JoinCode,
                Status = session.Status,
                CreatedAt = session.CreatedAt,
            };
        }

        public async Task<QuizSessionDetailsDto> GetByIdAsync(int id, CancellationToken cancellationToken)
        {
            var userId = currentUser.Id;
            var isAdmin = currentUser.IsAdmin;
            return await sessions.FindByIdAsync(id, s => new QuizSessionDetailsDto
            {
                Id = s.Id,
                QuizId = s.QuizId,
                QuizTitle = s.Quiz.Title,
                HostId = s.HostId,
                HostName = s.Host.UserName,
                JoinCode = s.JoinCode,
                Status = s.Status,
                CreatedAt = s.CreatedAt,
                StartedAt = s.StartedAt,
                EndedAt = s.EndedAt,
                CurrentQuestionIndex = s.CurrentQuestionIndex,
                Participants = s.Participants.Where(p => p.IsActive).Select(p => new SessionParticipantDto
                {
                    UserId = p.UserId,
                    Username = p.User.UserName,
                    Score = p.Score,
                    JoinedAt = p.JoinedAt,
                }).ToList(),
            }, cancellationToken, s => s.Quiz.IsPublic || s.HostId == userId || s.Quiz.AppUserId == userId ||
                isAdmin || s.Participants.Any(p => p.UserId == userId)) ?? throw SessionNotFound();
        }

        /// <summary>The session behind a join code, if it still accepts players.</summary>
        public async Task<QuizSessionJoinInfoDto> GetByJoinCodeAsync(string joinCode, CancellationToken cancellationToken)
        {
            var session = await sessions.FindByJoinCodeAsync(joinCode, s => new QuizSessionJoinInfoDto
            {
                Id = s.Id,
                QuizId = s.QuizId,
                QuizTitle = s.Quiz.Title,
                HostId = s.HostId,
                HostName = s.Host.UserName,
                Status = s.Status,
            }, cancellationToken) ?? throw SessionNotFound();

            if (session.Status is not (QuizSession.Waiting or QuizSession.Active))
            {
                throw new BadRequestException("This session is no longer accepting participants");
            }
            return session;
        }

        public Task<List<HostedQuizSessionDto>> ListHostedAsync(CancellationToken cancellationToken) =>
            sessions.ListByHostAsync(currentUser.Id, s => new HostedQuizSessionDto
            {
                Id = s.Id,
                QuizId = s.QuizId,
                QuizTitle = s.Quiz.Title,
                JoinCode = s.JoinCode,
                Status = s.Status,
                CreatedAt = s.CreatedAt,
                StartedAt = s.StartedAt,
                EndedAt = s.EndedAt,
                ParticipantCount = s.Participants.Count(p => p.IsActive),
            }, cancellationToken);

        /// <summary>The standings, for the host or anyone who joined the session.</summary>
        public async Task<QuizSessionResultDto> GetResultsAsync(int id, CancellationToken cancellationToken)
        {
            var userId = currentUser.Id;
            var access = await sessions.FindByIdAsync(id, s => new { s.HostId, Joined = s.Participants.Any(p => p.UserId == userId) }, cancellationToken)
                ?? throw SessionNotFound();
            if (access.HostId != userId && !access.Joined)
            {
                throw new ForbiddenException("Only the host or participants can view the results");
            }
            return await BuildResultsAsync(id, cancellationToken);
        }

        /// <summary>Ends the session from the REST API (host only). Ending a completed session again is allowed.</summary>
        public async Task EndAsync(int id, CancellationToken cancellationToken)
        {
            var session = await sessions.GetForUpdateAsync(id, cancellationToken) ?? throw SessionNotFound();
            if (!session.IsHost(currentUser.Id))
            {
                throw new ForbiddenException("Only the host can end the session");
            }
            session.Complete(Now);
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }

        public async Task<JoinSessionResult> JoinAsync(int sessionId, string connectionId, string? joinCode, CancellationToken cancellationToken)
        {
            var userId = currentUser.Id;
            var session = await sessions.GetLiveAsync(sessionId, cancellationToken) ?? throw SessionNotFound();
            var participant = await sessions.GetParticipantAsync(sessionId, userId, cancellationToken);
            var needsInvitation = !session.Quiz.IsPublic && !session.IsHost(userId) && participant == null;
            if (joinCode != session.JoinCode && (needsInvitation || joinCode != null))
            {
                throw SessionNotFound();
            }

            if (!session.IsJoinable)
            {
                throw new ConflictException("Cannot join this session");
            }

            if (participant == null)
            {
                participant = QuizSessionParticipant.Join(sessionId, userId, connectionId, Now);
                sessions.AddParticipant(participant);
            }
            else
            {
                participant.Rejoin(connectionId, Now);
            }
            await unitOfWork.SaveChangesAsync(cancellationToken);

            var joined = new ParticipantJoinedDto
            {
                UserId = userId,
                Username = currentUser.UserName,
                Score = participant.Score,
                IsActive = participant.IsActive,
                JoinedAt = participant.JoinedAt,
            };
            // A late joiner gets the question being played
            var current = session.Status == QuizSession.Active ? session.CurrentQuestion : null;
            return new JoinSessionResult(joined, current == null ? null : ToLiveQuestion(current, session.CurrentQuestionIndex));
        }

        /// <summary>Marks the user's participant on this connection as having left, if there is one.</summary>
        public async Task<LeaveSessionResult?> LeaveAsync(string connectionId, CancellationToken cancellationToken)
        {
            if (!currentUser.IsAuthenticated)
            {
                return null;
            }

            var participant = await sessions.GetParticipantByConnectionAsync(currentUser.Id, connectionId, cancellationToken);
            if (participant == null)
            {
                return null;
            }

            participant.Leave(Now);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return new LeaveSessionResult(participant.QuizSessionId,
                new ParticipantLeftDto { UserId = participant.UserId, Username = participant.User?.UserName, LeftAt = participant.LeftAt });
        }

        /// <summary>Starts the session. Returns the quiz title.</summary>
        public async Task<string> StartAsync(int sessionId, CancellationToken cancellationToken)
        {
            var session = await sessions.GetLiveAsync(sessionId, cancellationToken) ?? throw SessionNotFound();
            session.Start(currentUser.Id, Now);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return session.Quiz.Title;
        }

        public async Task<NextQuestionResult> NextQuestionAsync(int sessionId, CancellationToken cancellationToken)
        {
            var session = await sessions.GetLiveAsync(sessionId, cancellationToken) ?? throw SessionNotFound();
            var hadQuestion = session.CurrentQuestionIndex >= 0;
            var hasNext = session.AdvanceQuestion(currentUser.Id, Now);
            await unitOfWork.SaveChangesAsync(cancellationToken);

            return hasNext
                ? new NextQuestionResult(session.Quiz.Title, hadQuestion, ToLiveQuestion(session.CurrentQuestion!, session.CurrentQuestionIndex), null)
                : new NextQuestionResult(session.Quiz.Title, hadQuestion, null, await BuildResultsAsync(sessionId, cancellationToken));
        }

        public async Task<SubmitAnswerResult> SubmitAnswerAsync(int sessionId, int questionId, int answerId, int? timeTaken, CancellationToken cancellationToken)
        {
            var userId = currentUser.Id;
            var session = await sessions.GetLiveAsync(sessionId, cancellationToken) ?? throw SessionNotFound();
            session.EnsureActive();

            var participant = await sessions.GetParticipantAsync(sessionId, userId, cancellationToken)
                ?? throw new ForbiddenException("Not a participant in this session");

            var question = session.CurrentQuestion;
            if (question == null || question.Id != questionId)
            {
                throw new BadRequestException("Invalid question");
            }
            var answer = question.Answers.FirstOrDefault(a => a.Id == answerId)
                ?? throw new BadRequestException("Invalid answer");

            var (sessionAnswer, timeBonus) = participant.AnswerQuestion(question, answer, timeTaken);
            sessions.AddAnswer(sessionAnswer);
            try
            {
                await unitOfWork.SaveChangesAsync(cancellationToken);
            }
            catch (ConflictException)
            {
                throw new ConflictException("You have already answered this question");
            }

            return new SubmitAnswerResult(
                new AnswerResultDto
                {
                    IsCorrect = answer.IsCorrect,
                    Points = sessionAnswer.PointsEarned,
                    BasePoints = answer.IsCorrect ? question.Points : 0,
                    TimeBonus = timeBonus,
                    TimeTaken = timeTaken,
                    NewScore = participant.Score,
                },
                new ScoreUpdateDto { UserId = userId, Score = participant.Score, LastPoints = sessionAnswer.PointsEarned, TimeTaken = timeTaken });
        }

        /// <summary>Ends the session from the live host controls and returns the final standings.</summary>
        public async Task<EndLiveSessionResult> EndLiveAsync(int sessionId, CancellationToken cancellationToken)
        {
            var session = await sessions.GetLiveAsync(sessionId, cancellationToken) ?? throw SessionNotFound();
            session.End(currentUser.Id, Now);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return new EndLiveSessionResult(session.Quiz.Title, await BuildResultsAsync(sessionId, cancellationToken));
        }

        /// <summary>Players ranked by score, then by who joined first. The host is not a player.</summary>
        private async Task<QuizSessionResultDto> BuildResultsAsync(int sessionId, CancellationToken cancellationToken)
        {
            var session = await sessions.FindByIdAsync(sessionId, s => new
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
            }, cancellationToken) ?? throw SessionNotFound();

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

            return new QuizSessionResultDto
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
                TopParticipants = participants.Take(QuizSessionResultDto.TopParticipantCount).ToList(),
            };
        }

        private static LiveQuestionDto ToLiveQuestion(Question question, int index) => new()
        {
            QuestionIndex = index,
            QuestionId = question.Id,
            Text = question.Text,
            QuestionType = question.QuestionType,
            ImageUrl = question.ImageUrl,
            Answers = question.Answers.Select(a => new LiveAnswerDto { Id = a.Id, Text = a.Text }).ToList(),
        };

        private static NotFoundException SessionNotFound() => new("Session not found");
    }

    /// <summary>What to broadcast after a player joins; <paramref name="CurrentQuestion"/> goes to a late joiner.</summary>
    public record JoinSessionResult(ParticipantJoinedDto Joined, LiveQuestionDto? CurrentQuestion);

    /// <summary>
    /// What to broadcast after the host moves on: either the next <paramref name="Question"/>, or the final
    /// <paramref name="Results"/> when the quiz has no more questions.
    /// </summary>
    public record NextQuestionResult(string QuizTitle, bool CompletedPreviousQuestion, LiveQuestionDto? Question, QuizSessionResultDto? Results);

    public record LeaveSessionResult(int SessionId, ParticipantLeftDto Left);

    public record SubmitAnswerResult(AnswerResultDto Answer, ScoreUpdateDto Score);

    public record EndLiveSessionResult(string QuizTitle, QuizSessionResultDto Results);
}
