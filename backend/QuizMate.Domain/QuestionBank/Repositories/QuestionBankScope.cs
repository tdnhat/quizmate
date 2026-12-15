namespace QuizMate.Domain.QuestionBank.Repositories
{
    public enum QuestionBankScope { Mine, Public, All }

    public static class QuestionBankScopes
    {
        // Keep endpoint defaults at the API boundary, including legacy unknown strings.
        public static QuestionBankScope Parse(string? value, QuestionBankScope fallback) =>
            value?.ToLowerInvariant() switch
            {
                "mine" => QuestionBankScope.Mine,
                "public" => QuestionBankScope.Public,
                "all" => QuestionBankScope.All,
                _ => fallback,
            };
    }
}
