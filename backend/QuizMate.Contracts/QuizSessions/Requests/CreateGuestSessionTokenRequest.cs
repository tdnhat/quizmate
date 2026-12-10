namespace QuizMate.Contracts.QuizSessions.Requests
{
    public sealed class CreateGuestSessionTokenRequest
    {
        public string JoinCode { get; set; } = string.Empty;
        public string DisplayName { get; set; } = string.Empty;
    }
}
