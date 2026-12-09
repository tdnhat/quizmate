namespace QuizMate.Domain.Quizzes.Entities
{
    public partial class SavedQuiz
    {
        public static SavedQuiz Create(int quizId, int userId) => new()
        {
            QuizId = quizId,
            AppUserId = userId,
        };
    }
}
