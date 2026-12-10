namespace QuizMate.Contracts.QuizSessions.Responses
{
    public sealed class CreateGuestSessionTokenResponse
    {
        public int SessionId { get; set; }
        public Guid GuestId { get; set; }
        public string DisplayName { get; set; } = string.Empty;
        public string Token { get; set; } = string.Empty;
        public DateTime ExpiresAt { get; set; }
    }
}
