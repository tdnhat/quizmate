using Microsoft.EntityFrameworkCore;
using QuizMate.Infrastructure.Data;
using QuizMate.Application.Interfaces;
using Microsoft.AspNetCore.Identity;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Repositories;
namespace QuizMate.Infrastructure.Repositories
{
    public class UnitOfWork : IUnitOfWork
    {
        private readonly ApplicationDbContext _context;
        public IQuizRepository QuizRepository { get; private set; }
        public IQuestionRepository QuestionRepository { get; private set; }
        public IAnswerRepository AnswerRepository { get; private set; }
        public IResultRepository ResultRepository { get; private set; }
        public ICategoryRepository CategoryRepository { get; private set; }

        public IQuizSessionRepository QuizSessionRepository { get; private set; }
        public ISavedQuizRepository SavedQuizRepository { get; private set; }

        public UnitOfWork(ApplicationDbContext context)
        {
            _context = context;
            QuizRepository = new QuizRepository(context);
            QuestionRepository = new QuestionRepository(context);
            AnswerRepository = new AnswerRepository(context);
            ResultRepository = new ResultRepository(context);
            CategoryRepository = new CategoryRepository(context);
            QuizSessionRepository = new QuizSessionRepository(context);
            SavedQuizRepository = new SavedQuizRepository(context);
        }
        public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
        {
            return _context.SaveChangesAsync(cancellationToken);
        }

        public async Task ExecuteTransactionAsync(Func<CancellationToken, Task> action, CancellationToken cancellationToken = default)
        {
            await ExecuteTransactionAsync(async ct =>
            {
                await action(ct);
                return true;
            }, cancellationToken);
        }

        public async Task<T> ExecuteTransactionAsync<T>(Func<CancellationToken, Task<T>> action, CancellationToken cancellationToken = default)
        {
            if (_context.Database.CurrentTransaction != null)
            {
                // Already inside a transaction: let the outer call commit or roll back
                return await action(cancellationToken);
            }

            await using var transaction = await _context.Database.BeginTransactionAsync(cancellationToken);
            var result = await action(cancellationToken);
            await _context.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return result;
        }

        public void Dispose()
        {
            _context.Dispose();
        }
    }
}