using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace QuizMate.Infrastructure.Data
{
    /// <summary>
    /// Used by the EF Core tools (migrations add, migrations bundle) so they do not have to start
    /// QuizMate.Api, which requires secrets at startup. The bundle receives the real connection
    /// string with --connection when it runs.
    /// </summary>
    public class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<ApplicationDbContext>
    {
        public ApplicationDbContext CreateDbContext(string[] args)
        {
            var connectionString = Environment.GetEnvironmentVariable("ConnectionStrings__DefaultConnection")
                ?? "Host=localhost;Database=quizmate;Username=postgres";
            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseNpgsql(connectionString)
                .Options;
            return new ApplicationDbContext(options);
        }
    }
}
