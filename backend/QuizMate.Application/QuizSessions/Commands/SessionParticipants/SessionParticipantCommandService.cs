using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Application.Interfaces;
using QuizMate.Application.QuizSessions.Realtime;
using QuizMate.Application.QuizSessions.Mappers;
using QuizMate.Application.QuizSessions.Policies;
using QuizMate.Contracts.QuizSessions.Requests;
using QuizMate.Contracts.QuizSessions.Responses;
using QuizMate.Domain.Common;
using QuizMate.Domain.QuizSessions.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.QuizSessions.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Grading;

namespace QuizMate.Application.QuizSessions.Commands.SessionParticipants
{
    internal sealed class SessionParticipantCommandService : ISessionParticipantCommandService
    {
        private readonly ILogger<SessionParticipantCommandService> _logger;
        private readonly IQuizSessionRepository _quizSessionRepo;
        private readonly IQuizSessionParticipantRepository _quizSessionParticipantRepo;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;
        private readonly IWebSocketConnectionStore _webSocketConnectionStore;
        private readonly IQuizSessionRealtimePusher _quizSessionRealtimePusher;
        private readonly ITokenService _tokenService;

        public SessionParticipantCommandService(IQuizSessionRepository quizSessionRepo
            , IQuizSessionParticipantRepository quizSessionParticipantRepo
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , TimeProvider timeProvider
            , IWebSocketConnectionStore webSocketConnectionStore
            , IQuizSessionRealtimePusher quizSessionRealtimePusher
            , ITokenService tokenService
            , ILogger<SessionParticipantCommandService> logger)
        {
            _logger = logger;
            _quizSessionRepo = quizSessionRepo;
            _quizSessionParticipantRepo = quizSessionParticipantRepo;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
            _webSocketConnectionStore = webSocketConnectionStore;
            _quizSessionRealtimePusher = quizSessionRealtimePusher;
            _tokenService = tokenService;
        }

        private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

        public async Task<CreateGuestSessionTokenResponse> CreateGuestTokenAsync(int sessionId
            , string joinCode
            , string displayName
            , CancellationToken cancellationToken)
        {
            var trimmedName = (displayName ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(trimmedName) || trimmedName.Length > QuizSessionParticipant.MaxGuestNameLength)
            {
                throw new BadRequestException($"Display name must be between 1 and {QuizSessionParticipant.MaxGuestNameLength} characters.");
            }

            var trimmedJoinCode = (joinCode ?? string.Empty).Trim();
            var session = await _quizSessionRepo.FindLiveAsync(sessionId, cancellationToken) ?? throw new NotFoundException("Session not found");
            if (!session.MatchesJoinCode(trimmedJoinCode))
            {
                throw new NotFoundException("Session not found");
            }

            if (!session.IsJoinable)
            {
                throw new ConflictException("Cannot join this session");
            }

            var guestId = Guid.NewGuid();
            var lifetime = QuizSessionLifetime.WaitingTimeout
                + QuizSessionLifetime.ActiveTimeout
                + TimeSpan.FromMinutes(QuizSessionLifetime.CleanupIntervalMinutes);
            var tokenResult = _tokenService.CreateGuestSessionToken(session.Id, guestId, trimmedName, lifetime);

            return new CreateGuestSessionTokenResponse
            {
                SessionId = session.Id,
                GuestId = guestId,
                DisplayName = trimmedName,
                Token = tokenResult.Token,
                ExpiresAt = tokenResult.ExpiresAt,
            };
        }

        public async Task<JoinQuizSessionResponse> JoinAsync(int sessionId, string? joinCode, CancellationToken cancellationToken)
        {
            var connectionId = _currentUser.WsConnectionId;
            if (string.IsNullOrEmpty(connectionId))
            {
                throw new BadRequestException("A realtime connection is required to join a session");
            }

            var isGuest = _currentUser.IsGuest;
            if (isGuest && _currentUser.GuestSessionId != sessionId)
            {
                throw new ForbiddenException("This guest token is not valid for the requested session.");
            }

            var session = await _quizSessionRepo.FindLiveAsync(sessionId, cancellationToken) ?? throw new NotFoundException("Session not found");
            var ownerKey = _currentUser.WsOwnerKey;

            QuizSessionParticipant? participant;
            if (isGuest)
            {
                var guestId = _currentUser.GuestId ?? throw new UnauthorizedException("Invalid guest session.");
                if (joinCode != null && !session.MatchesJoinCode(joinCode))
                {
                    throw new NotFoundException("Session not found");
                }

                participant = await _quizSessionParticipantRepo.FindBySessionAndGuestAsync(sessionId, guestId, cancellationToken);
            }
            else
            {
                var userId = _currentUser.Id;
                participant = await _quizSessionParticipantRepo.FindBySessionAndUserAsync(sessionId, userId, cancellationToken);
                var needsInvitation = !session.Quiz.IsPublic && !session.IsHost(userId) && participant == null;
                if (!session.MatchesJoinCode(joinCode) && (needsInvitation || joinCode != null))
                {
                    throw new NotFoundException("Session not found");
                }
            }

            if (!session.IsJoinable)
            {
                throw new ConflictException("Cannot join this session");
            }

            if (!await _webSocketConnectionStore.IsOwnedByAsync(ownerKey, connectionId, cancellationToken))
            {
                throw new BadRequestException("An active realtime connection for the current user is required to join a session");
            }

            if (participant == null)
            {
                participant = isGuest
                    ? QuizSessionParticipant.JoinAsGuest(sessionId, _currentUser.GuestId!.Value, _currentUser.UserName, connectionId, Now)
                    : QuizSessionParticipant.Join(sessionId, _currentUser.Id, connectionId, Now);
                _quizSessionParticipantRepo.Add(participant);
            }
            else
            {
                participant.Rejoin(connectionId, Now);
            }
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            bool subscribed;
            try
            {
                subscribed = await _webSocketConnectionStore.TrySubscribeAsync(ownerKey
                    , connectionId
                    , WebSocketEnum.ActionType.QuizSession
                    , WebSocketServiceExtensions.ToHubData(sessionId)
                    , cancellationToken);
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                _logger.LogWarning(exception, "Could not subscribe {OwnerKey} after joining quiz session {SessionId}", ownerKey, sessionId);
                throw new ConflictException("Could not subscribe to realtime updates. Retry joining the session.");
            }

            if (!subscribed)
            {
                throw new ConflictException("The realtime connection closed. Reconnect and retry joining the session.");
            }

            var displayName = isGuest ? participant.DisplayName : _currentUser.UserName;
            await _quizSessionRealtimePusher.PushRealtimeWhenParticipantJoinedAsync(participant, displayName, cancellationToken);

            var current = session.Status == QuizSessionStatus.Active ? session.CurrentQuestion : null;
            var existingAnswer = current == null
                ? null
                : await _quizSessionParticipantRepo.FindAnswerAsync(sessionId, participant.Id, current.Id, cancellationToken);
            return new JoinQuizSessionResponse
            {
                Participant = new QuizSessionParticipantJoinedMessage
                {
                    ParticipantId = participant.Id,
                    UserId = participant.DisplayUserId,
                    Username = displayName,
                    Score = participant.Score,
                    IsActive = participant.IsActive,
                    IsGuest = participant.IsGuest,
                    JoinedAt = participant.JoinedAt,
                },
                CurrentQuestion = current == null ? null : LiveQuestionMapper.Map(current, session.CurrentQuestionIndex, session.Id, session.GetRemainingAnswerSeconds(current, Now)),
                CurrentQuestionSubmission = existingAnswer == null
                    ? null
                    : new CurrentQuestionSubmissionResponse
                    {
                        IsCorrect = existingAnswer.IsCorrect,
                        Points = existingAnswer.EarnedPoints,
                        TimeTaken = (int)Math.Round(existingAnswer.TimeTaken.TotalSeconds),
                    },
            };
        }

        public async Task LeaveAsync(string connectionId, CancellationToken cancellationToken)
        {
            if (!_currentUser.IsAuthenticated)
            {
                return;
            }

            var participant = _currentUser.IsGuest
                ? (_currentUser.GuestId.HasValue
                    ? await _quizSessionParticipantRepo.FindByGuestConnectionAsync(_currentUser.GuestId.Value, connectionId, cancellationToken)
                    : null)
                : await _quizSessionParticipantRepo.FindByConnectionAsync(_currentUser.Id, connectionId, cancellationToken);

            if (participant == null)
            {
                return;
            }

            participant.Leave(Now);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            await _quizSessionRealtimePusher.PushRealtimeWhenParticipantLeftAsync(participant, cancellationToken);
        }

        public async Task<SubmitQuizSessionAnswerResponse> SubmitAnswerAsync(int sessionId, SubmitQuizSessionAnswerRequest request, CancellationToken cancellationToken)
        {
            var questionId = request.QuestionId;
            var input = new SubmittedAnswerInput(questionId
                , request.AnswerId
                , request.SelectedAnswerIds
                , request.TextAnswer
                , request.MatchingPairs?
                    .Select(pair => new MatchingPairInput(pair.AnswerId, pair.MatchedText))
                    .ToList()
                , request.OrderedAnswerIds);
            if (_currentUser.IsGuest && _currentUser.GuestSessionId != sessionId)
            {
                throw new ForbiddenException("This guest token is not valid for the requested session.");
            }

            var (participant, sessionAnswer, serverTimeTaken, response) = await _unitOfWork.ExecuteTransactionAsync(async token =>
            {
                var session = await _quizSessionRepo.FindForAnswerSubmissionAsync(sessionId, token)
                    ?? throw new NotFoundException("Session not found");
                session.EnsureActive();

                var currentParticipant = _currentUser.IsGuest
                    ? await _quizSessionParticipantRepo.FindBySessionAndGuestAsync(sessionId, _currentUser.GuestId ?? Guid.Empty, token)
                    : await _quizSessionParticipantRepo.FindBySessionAndUserAsync(sessionId, _currentUser.Id, token);
                if (currentParticipant == null)
                {
                    throw new ForbiddenException("Not a participant in this session");
                }

                var currentQuestion = await _quizSessionRepo.FindPublishedQuestionAtAsync(session.PublishedId
                    , session.CurrentQuestionIndex
                    , token);
                var question = session.GetAnswerableQuestion(currentQuestion, questionId);
                if (await _quizSessionParticipantRepo.HasAnsweredAsync(sessionId, currentParticipant.Id, questionId, token))
                {
                    throw new ConflictException(QuizSessionParticipant.AlreadyAnsweredMessage);
                }

                var answeredAt = Now;
                var computedTimeTaken = session.ComputeAnswerTimeTakenSeconds(question, answeredAt);
                var (submittedAnswer, basePoints, timeBonus) = currentParticipant.AnswerQuestion(question, input, computedTimeTaken, answeredAt);
                await _unitOfWork.SaveChangesAsync(token);

                return (currentParticipant, submittedAnswer, computedTimeTaken, new SubmitQuizSessionAnswerResponse
                {
                    IsCorrect = submittedAnswer.IsCorrect,
                    Points = submittedAnswer.EarnedPoints,
                    BasePoints = basePoints,
                    TimeBonus = timeBonus,
                    TimeTaken = computedTimeTaken,
                    NewScore = currentParticipant.Score,
                });
            }, cancellationToken: cancellationToken);

            await _quizSessionRealtimePusher.PushRealtimeWhenScoreUpdatedAsync(participant, sessionAnswer, serverTimeTaken, cancellationToken);
            return response;
        }
    }
}
