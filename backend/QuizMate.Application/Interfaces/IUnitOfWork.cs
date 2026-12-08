using QuizMate.Domain.Repositories;

namespace QuizMate.Application.Interfaces
{
    public interface IUnitOfWork : IDisposable
    {
        IQuizRepository QuizRepository { get; }
        IQuestionRepository QuestionRepository { get; }
        IAnswerRepository AnswerRepository { get; }
        IResultRepository ResultRepository { get; }
        ICategoryRepository CategoryRepository { get; }
        IQuizSessionRepository QuizSessionRepository { get; }
        ISavedQuizRepository SavedQuizRepository { get; }

        /// <summary>Saves all changes of the current use case. Repositories never save.</summary>
        Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);

        /// <summary>Runs <paramref name="action"/> in a database transaction, committing only if it completes.</summary>
        Task ExecuteTransactionAsync(Func<CancellationToken, Task> action, CancellationToken cancellationToken = default);

        /// <inheritdoc cref="ExecuteTransactionAsync(Func{CancellationToken, Task}, CancellationToken)"/>
        Task<T> ExecuteTransactionAsync<T>(Func<CancellationToken, Task<T>> action, CancellationToken cancellationToken = default);
    }
}