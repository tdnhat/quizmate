using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.QuizSessions;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Api.Hubs
{
    /// <summary>
    /// Live sessions. Each method dispatches one command, which saves, and then broadcasts the result. Groups are
    /// named after the session id. Method names, event names and payloads are the frontend's SignalR contract.
    /// </summary>
    [Authorize]
    public class QuizSessionHub(ICommandDispatcher commands, ILogger<QuizSessionHub> logger) : Hub
    {
        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            logger.LogDebug("Client disconnected: {ConnectionId}", Context.ConnectionId);
            var left = await commands.SendAsync(new LeaveQuizSessionCommand(Context.ConnectionId));
            if (left != null)
            {
                await Clients.Group(left.SessionId).SendAsync("participantLeft", left.Left);
            }
            await base.OnDisconnectedAsync(exception);
        }

        public Task JoinSession(string sessionId) => RunAsync("joining session", sessionId, async () =>
        {
            var result = await commands.SendAsync(new JoinQuizSessionCommand(sessionId, Context.ConnectionId));
            await Groups.AddToGroupAsync(Context.ConnectionId, sessionId);
            await Clients.Group(sessionId).SendAsync("participantJoined", result.Joined);
            if (result.CurrentQuestion != null)
            {
                await Clients.Caller.SendAsync("currentQuestion", result.CurrentQuestion);
            }
        });

        public Task StartSession(string sessionId) => RunAsync("starting session", sessionId, async () =>
        {
            var quizTitle = await commands.SendAsync(new StartQuizSessionCommand(sessionId));
            logger.LogInformation("Session {SessionId} started", sessionId);
            await Clients.Group(sessionId).SendAsync("sessionStateChanged", "Active", quizTitle);
            await Clients.Group(sessionId).SendAsync("sessionStarted");
        });

        public Task NextQuestion(string sessionId) => RunAsync("moving to next question", sessionId, async () =>
        {
            var result = await commands.SendAsync(new NextQuestionCommand(sessionId));
            if (result.CompletedPreviousQuestion)
            {
                await Clients.Group(sessionId).SendAsync("questionCompleted");
                await Clients.Group(sessionId).SendAsync("sessionStateChanged", "BetweenQuestions", result.QuizTitle);
            }

            if (result.Question != null)
            {
                await Clients.Group(sessionId).SendAsync("sessionStateChanged", "Active", result.QuizTitle);
                await Clients.Group(sessionId).SendAsync("newQuestion", result.Question);
            }
            else
            {
                logger.LogInformation("Session {SessionId} completed: no more questions", sessionId);
                await Clients.Group(sessionId).SendAsync("sessionStateChanged", "ShowingResults", result.QuizTitle);
                await Clients.Group(sessionId).SendAsync("showingResults");
                await Clients.Group(sessionId).SendAsync("quizEnded", result.Results);
            }
        });

        public Task SubmitAnswer(string sessionId, string questionId, string answerId, int? timeTaken = null) =>
            RunAsync("submitting answer", sessionId, async () =>
            {
                var result = await commands.SendAsync(new SubmitSessionAnswerCommand(sessionId, questionId, answerId, timeTaken));
                await Clients.Caller.SendAsync("answerResult", result.Answer);
                await Clients.Group(sessionId).SendAsync("scoreUpdate", result.Score);
            });

        public Task EndSession(string sessionId) => RunAsync("ending session", sessionId, async () =>
        {
            var result = await commands.SendAsync(new EndLiveQuizSessionCommand(sessionId));
            await Clients.Group(sessionId).SendAsync("sessionStateChanged", "Ended", result.QuizTitle);
            await Clients.Group(sessionId).SendAsync("showingResults");
            await Clients.Group(sessionId).SendAsync("quizEnded", result.Results);
            logger.LogInformation("Session {SessionId} ended by the host", sessionId);
        });

        /// <summary>
        /// Runs a hub method and reports failures as "Error {action}: {reason}". Rule violations carry their message;
        /// unexpected errors do not reveal internals.
        /// </summary>
        private async Task RunAsync(string action, string sessionId, Func<Task> body)
        {
            try
            {
                await body();
            }
            catch (Exception ex) when (ex is NotFoundException or BadRequestException or ForbiddenException or ConflictException or UnauthorizedAccessException)
            {
                logger.LogDebug(ex, "Rejected {Action} for session {SessionId}", action, sessionId);
                throw new HubException($"Error {action}: {ex.Message}");
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Failed {Action} for session {SessionId}", action, sessionId);
                throw new HubException($"Error {action}: An unexpected error occurred.");
            }
        }
    }
}
