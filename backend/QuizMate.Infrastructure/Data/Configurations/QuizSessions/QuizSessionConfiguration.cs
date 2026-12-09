using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.QuizSessions.Entities;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.QuizSessions
{
    public sealed class QuizSessionConfiguration : IEntityTypeConfiguration<QuizSession>
    {
        public void Configure(EntityTypeBuilder<QuizSession> entity)
        {
            entity.HasOne(qs => qs.Quiz)
                .WithMany()
                .HasForeignKey(qs => qs.QuizId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(qs => qs.Host)
                .WithMany()
                .HasForeignKey(qs => qs.HostId)
                .OnDelete(DeleteBehavior.NoAction);

            entity.HasMany(qs => qs.Participants)
                .WithOne(p => p.QuizSession)
                .HasForeignKey(p => p.QuizSessionId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.ToTable(table => table.HasCheckConstraint(
                "ck_quiz_sessions_status",
                $"\"Status\" IN ('{QuizSession.Waiting}', '{QuizSession.Active}', '{QuizSession.Completed}')"));

            // xmin detects races between host actions and the abandoned-session cleanup job.
            entity.Property<uint>("xmin")
                .IsRowVersion();

            entity.HasIndex(qs => qs.JoinCode)
                .IsUnique()
                .HasFilter("\"Status\" IN ('Waiting', 'Active')")
                .HasDatabaseName("ux_quiz_sessions_join_code");
        }
    }
}
