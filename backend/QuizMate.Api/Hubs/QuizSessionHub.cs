using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.QuizSessions;
using QuizMate.Application.QuizSessions.Commands.SessionParticipants;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Api.Hubs
{
    /// <summary>
    /// Live sessions. Each method dispatches one command, which saves, and then broadcasts the result. Groups are
    /// named after the session id. Method names, event names and payloads are the frontend's SignalR contract.
    /// </summary>
    [Authorize]
    public class QuizSessionHub : Hub
    {
        private readonly ICommandDispatcher _commands;
        private readonly ILogger<QuizSessionHub> _logger;

        public QuizSessionHub(ICommandDispatcher commands
            , ILogger<QuizSessionHub> logger)
        {
            _commands = commands;
            _logger = logger;
        }

        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            _logger.LogDebug("Client disconnected: {ConnectionId}", Context.ConnectionId);
            var left = await _commands.SendAsync(new LeaveQuizSessionCommand(Context.ConnectionId));
            if (left != null)
            {
                await Clients.Group(SessionGroupName(left.SessionId)).SendAsync("participantLeft", left.Left);
            }
            await base.OnDisconnectedAsync(exception);
        }

        public Task JoinSession(int sessionId) => JoinSessionAsync(sessionId, null);

        public Task JoinSessionWithCode(int sessionId, string joinCode) => JoinSessionAsync(sessionId, joinCode);

        private Task JoinSessionAsync(int sessionId, string? joinCode) => RunAsync("joining session", sessionId, async () =>
        {
            var ct = Context.ConnectionAborted;
            var result = await _commands.SendAsync(new JoinQuizSessionCommand(sessionId, Context.ConnectionId, joinCode), ct);
            await Groups.AddToGroupAsync(Context.ConnectionId, SessionGroupName(sessionId), ct);
            await Clients.Group(SessionGroupName(sessionId)).SendAsync("participantJoined", result.Joined, ct);
            if (result.CurrentQuestion != null)
            {
                await Clients.Caller.SendAsync("currentQuestion", result.CurrentQuestion, ct);
            }
        });

        public Task StartSession(int sessionId) => RunAsync("starting session", sessionId, async () =>
        {
            var ct = Context.ConnectionAborted;
            var quizTitle = await _commands.SendAsync(new StartQuizSessionCommand(sessionId), ct);
            _logger.LogInformation("Session {SessionId} started", sessionId);
            await Clients.Group(SessionGroupName(sessionId)).SendAsync("sessionStateChanged", "Active", quizTitle, ct);
            await Clients.Group(SessionGroupName(sessionId)).SendAsync("sessionStarted", ct);
        });

        public Task NextQuestion(int sessionId) => RunAsync("moving to next question", sessionId, async () =>
        {
            var ct = Context.ConnectionAborted;
            var result = await _commands.SendAsync(new NextQuestionCommand(sessionId), ct);
            if (result.CompletedPreviousQuestion)
            {
                await Clients.Group(SessionGroupName(sessionId)).SendAsync("questionCompleted", ct);
                await Clients.Group(SessionGroupName(sessionId)).SendAsync("sessionStateChanged", "BetweenQuestions", result.QuizTitle, ct);
            }

            if (result.Question != null)
            {
                await Clients.Group(SessionGroupName(sessionId)).SendAsync("sessionStateChanged", "Active", result.QuizTitle, ct);
                await Clients.Group(SessionGroupName(sessionId)).SendAsync("newQuestion", result.Question, ct);
            }
            else
            {
                _logger.LogInformation("Session {SessionId} completed: no more questions", sessionId);
                await Clients.Group(SessionGroupName(sessionId)).SendAsync("sessionStateChanged", "ShowingResults", result.QuizTitle, ct);
                await Clients.Group(SessionGroupName(sessionId)).SendAsync("showingResults", ct);
                await Clients.Group(SessionGroupName(sessionId)).SendAsync("quizEnded", result.Results, ct);
            }
        });

        public Task SubmitAnswer(int sessionId, int questionId, int answerId, int? timeTaken = null) =>
            RunAsync("submitting answer", sessionId, async () =>
            {
                var ct = Context.ConnectionAborted;
                var result = await _commands.SendAsync(new SubmitSessionAnswerCommand(sessionId, questionId, answerId, timeTaken), ct);
                await Clients.Caller.SendAsync("answerResult", result.Answer, ct);
                await Clients.Group(SessionGroupName(sessionId)).SendAsync("scoreUpdate", result.Score, ct);
            });

        public Task EndSession(int sessionId) => RunAsync("ending session", sessionId, async () =>
        {
            var ct = Context.ConnectionAborted;
            var result = await _commands.SendAsync(new EndLiveQuizSessionCommand(sessionId), ct);
            await Clients.Group(SessionGroupName(sessionId)).SendAsync("sessionStateChanged", "Ended", result.QuizTitle, ct);
            await Clients.Group(SessionGroupName(sessionId)).SendAsync("showingResults", ct);
            await Clients.Group(SessionGroupName(sessionId)).SendAsync("quizEnded", result.Results, ct);
            _logger.LogInformation("Session {SessionId} ended by the host", sessionId);
        });

        /// <summary>
        /// Runs a hub method and reports failures as "Error {action}: {reason}". Rule violations carry their message;
        /// unexpected errors do not reveal internals.
        /// </summary>
        private static string SessionGroupName(int sessionId) =>
            sessionId.ToString(System.Globalization.CultureInfo.InvariantCulture);

        private async Task RunAsync(string action, int sessionId, Func<Task> body)
        {
            try
            {
                await body();
            }
            catch (Exception ex) when (ex is NotFoundException or BadRequestException or ForbiddenException or ConflictException or UnauthorizedAccessException)
            {
                _logger.LogDebug(ex, "Rejected {Action} for session {SessionId}", action, sessionId);
                throw new HubException($"Error {action}: {ex.Message}");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed {Action} for session {SessionId}", action, sessionId);
                throw new HubException($"Error {action}: An unexpected error occurred.");
            }
        }
    }
}
