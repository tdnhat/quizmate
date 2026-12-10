namespace QuizMate.Application.Quizzes.Policies
{
    public static class QuizPublishDefaults
    {
        /// <summary>Drafts with more questions are published by a background job instead of during the request.</summary>
        public const int InlineQuestionLimit = 50;

        public const string StaleDraftMessage = "The quiz changed after this draft was saved. Reload it before publishing.";
        internal const string InactiveCategoryMessage = "Selected category is inactive.";
        public const string UnexpectedFailureMessage = "Publishing failed unexpectedly. Try again.";
    }
}
