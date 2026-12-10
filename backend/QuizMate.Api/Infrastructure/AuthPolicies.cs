namespace QuizMate.Api.Infrastructure
{
    public static class AuthPolicies
    {
        public const string GuestSessionScheme = "GuestSession";
        public const string UserOrGuestSession = "UserOrGuestSession";
    }
}
