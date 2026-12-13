using QuizMate.Domain.Common;

namespace QuizMate.Domain.Enums
{
    public static class WebSocketEnum
    {
        public enum ActionType
        {
            [StringValue("NotifyConnectionId")]
            WsConnectionId = 0,

            [StringValue("QuizSessionHub")]
            QuizSession = 1,

            [StringValue("QuizLeaderboardHub")]
            QuizLeaderboard = 2,

            [StringValue("QuizPublishHub")]
            QuizPublish = 3,

            [StringValue("AccountUpdatesHub")]
            AccountUpdates = 4,
        }

        // Values are part of the client contract. Add new values without renumbering existing ones.
        public enum MessageContentType
        {
            SubscribeHub = 0,
            UnsubscribeHub = 1,

            WsConnected = 2,

            QuizSessionParticipantJoined = 100,
            QuizSessionParticipantLeft = 101,
            QuizSessionStarted = 102,
            QuizSessionQuestionStarted = 103,
            QuizSessionQuestionCompleted = 104,
            QuizSessionScoreUpdated = 105,
            QuizSessionCompleted = 106,
            QuizSessionEnded = 107,

            QuizLeaderboardUpdated = 200,

            QuizPublishSucceeded = 300,
            QuizPublishFailed = 301,

            AssignmentsChanged = 400,
            WeeklyDigestReady = 401,
            AccessChanged = 402,
        }
    }
}
