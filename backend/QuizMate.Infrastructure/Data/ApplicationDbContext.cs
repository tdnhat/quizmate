using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Categories.Entities;
using QuizMate.Domain.QuizSessions.Entities;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Infrastructure.Data
{
    public class ApplicationDbContext
        : IdentityDbContext<AppUser, IdentityRole<int>, int>
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
            : base(options)
        {
        }

        public DbSet<Quiz> Quizzes { get; set; } = null!;
        public DbSet<Question> Questions { get; set; } = null!;
        public DbSet<Answer> Answers { get; set; } = null!;
        public DbSet<Result> Results { get; set; } = null!;
        public DbSet<ResultAnswer> ResultAnswers { get; set; } = null!;
        public DbSet<Category> Categories { get; set; } = null!;
        public DbSet<SavedQuiz> SavedQuizzes { get; set; } = null!;
        public DbSet<QuizSession> QuizSessions { get; set; } = null!;
        public DbSet<QuizSessionParticipant> QuizSessionParticipants { get; set; } = null!;
        public DbSet<QuizSessionAnswer> QuizSessionAnswers { get; set; } = null!;

        protected override void OnModelCreating(ModelBuilder builder)
        {
            base.OnModelCreating(builder);

            builder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);

            // The legacy Npgsql timestamp switch changes DateTime inference. Pin the type to match InitialCreate.
            foreach (var property in builder.Model.GetEntityTypes().SelectMany(t => t.GetProperties())
                         .Where(p => p.ClrType == typeof(DateTime) || p.ClrType == typeof(DateTime?)))
            {
                property.SetColumnType("timestamp with time zone");
            }
        }
    }
}
