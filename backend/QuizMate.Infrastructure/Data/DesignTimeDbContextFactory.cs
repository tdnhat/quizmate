using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using QuizMate.Infrastructure.Settings;

namespace QuizMate.Infrastructure.Data
{
    public class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<ApplicationDbContext>
    {
        public ApplicationDbContext CreateDbContext(string[] args)
        {
            AppContext.SetSwitch("Npgsql.EnableLegacyTimestampBehavior", true);
            AppContext.SetSwitch("Npgsql.DisableDateTimeInfinityConversions", true);

            var connectionString = Environment.GetEnvironmentVariable(
                ConnectionStringsSettings.SectionName + "__" + nameof(ConnectionStringsSettings.DefaultConnection))
                ?? "Host=localhost;Database=quizmate;Username=postgres";
            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseLazyLoadingProxies()
                .UseNpgsql(connectionString)
                .Options;
            return new ApplicationDbContext(options);
        }
    }
}
