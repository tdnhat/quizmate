namespace QuizMate.Domain.Exceptions
{
    public sealed class AccountConflictException : ConflictException
    {
        private AccountConflictException(string code, string message) : base(message)
        {
            Code = code;
        }

        public string Code { get; }

        public static AccountConflictException DuplicateEmail() =>
            new(nameof(DuplicateEmail), "Email is already registered");

        public static AccountConflictException DuplicateUserName() =>
            new(nameof(DuplicateUserName), "Username is already taken");
    }
}
