using Microsoft.EntityFrameworkCore.Diagnostics;
using Npgsql;
using QuizMate.Domain.Exceptions;
using QuizMate.Infrastructure.Data.Configurations.Identity;

namespace QuizMate.Infrastructure.Data.Interceptors
{
    internal sealed class AccountUniquenessSaveChangesInterceptor : SaveChangesInterceptor
    {
        public override void SaveChangesFailed(DbContextErrorEventData eventData) =>
            ThrowAccountConflict(eventData.Exception);

        public override Task SaveChangesFailedAsync(DbContextErrorEventData eventData, CancellationToken cancellationToken = default)
        {
            ThrowAccountConflict(eventData.Exception);
            return Task.CompletedTask;
        }

        private static void ThrowAccountConflict(Exception exception)
        {
            // Identity saves through its own store, so translate database races here for both registration and profile updates.
            if (exception.InnerException is not PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } violation)
            {
                return;
            }

            switch (violation.ConstraintName)
            {
                case AppUserConfiguration.UniqueEmailIndex:
                    throw AccountConflictException.DuplicateEmail();
                case AppUserConfiguration.UniqueUserNameIndex:
                    throw AccountConflictException.DuplicateUserName();
            }
        }
    }
}
