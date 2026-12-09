using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using QuizMate.Domain.Common;

namespace QuizMate.Infrastructure.Data.Interceptors
{
    /// <summary>Also stamps direct saves such as ASP.NET Core Identity operations.</summary>
    public sealed class AuditSaveChangesInterceptor : SaveChangesInterceptor
    {
        private readonly TimeProvider _timeProvider;

        public AuditSaveChangesInterceptor(TimeProvider timeProvider)
        {
            _timeProvider = timeProvider;
        }

        public override InterceptionResult<int> SavingChanges(DbContextEventData eventData, InterceptionResult<int> result)
        {
            StampAuditFields(eventData.Context);
            return base.SavingChanges(eventData, result);
        }

        public override ValueTask<InterceptionResult<int>> SavingChangesAsync(
            DbContextEventData eventData,
            InterceptionResult<int> result,
            CancellationToken cancellationToken = default)
        {
            StampAuditFields(eventData.Context);
            return base.SavingChangesAsync(eventData, result, cancellationToken);
        }

        private void StampAuditFields(DbContext? context)
        {
            if (context == null)
            {
                return;
            }

            var now = _timeProvider.GetUtcNow().UtcDateTime;
            foreach (var entry in context.ChangeTracker.Entries())
            {
                if (entry.State == EntityState.Added && entry.Entity is IAuditableEntity auditable && auditable.CreatedAt == default)
                {
                    auditable.SetCreatedAt(now);
                }
                else if (entry.State == EntityState.Modified && entry.Entity is IFullAuditableEntity fullAuditable)
                {
                    fullAuditable.SetUpdatedAt(now);
                }
            }
        }
    }
}
