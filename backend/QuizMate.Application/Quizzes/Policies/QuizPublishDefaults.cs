namespace QuizMate.Application.Quizzes.Policies
{
    public static class QuizPublishDefaults
    {
        public const int InlineQuestionLimit = 50;

        public const string StaleDraftMessage = "The quiz changed after this draft was saved. Reload it before publishing.";
        internal const string InactiveSubjectMessage = "Selected subject is inactive.";
        public const string UnexpectedFailureMessage = "Publishing failed unexpectedly. Try again.";
    }
}
