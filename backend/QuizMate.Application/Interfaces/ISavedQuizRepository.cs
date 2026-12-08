using QuizMate.Domain.Entities;
using QuizMate.Contracts.Quiz;
namespace QuizMate.Application.Interfaces
{
    public interface ISavedQuizRepository
    {
        Task<bool> IsSavedByUserAsync(string quizId, string userId);
        Task<bool> ToggleSaveQuizAsync(string quizId, string userId);
        Task<IEnumerable<Quiz>> GetUserSavedQuizzesAsync(string userId, QuizQueryObject queryObject);
    }
} 