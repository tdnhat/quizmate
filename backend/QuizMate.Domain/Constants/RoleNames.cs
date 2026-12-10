namespace QuizMate.Domain.Constants
{
    /// <summary>The Identity roles. The role seed, authorization attributes and token claims use these names.</summary>
    public static class RoleNames
    {
        public const string Admin = "Admin";

        /// <summary>The role every registered account gets in V1.</summary>
        public const string User = "User";

        public const string Student = "Student";
        public const string Teacher = "Teacher";
        public const string Parent = "Parent";
    }
}
