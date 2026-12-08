using QuizMate.Domain.Entities;

namespace QuizMate.Application.Interfaces
{
    public interface IResultRepository
    {
        Task<IEnumerable<Result>> GetAllResultsAsync();
        Task<IEnumerable<Result>> GetResultsByUserIdAsync(string userId);
        Task<Result?> GetResultByIdAsync(string id);
        Task<Result> SubmitQuizAsync(Result result);
    }
}