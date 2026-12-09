using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Entities;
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

            entity.Property(qs => qs.Status)
                .HasConversion<string>();

            // PostgreSQL's xmin as the row version: of two host actions on the same session (start, next question,
            // end), or a host action racing CleanAbandonedQuizSessionsJob, the later save fails with
            // DbUpdateConcurrencyException (409) instead of overwriting the first.
            entity.Property<uint>("xmin")
                .IsRowVersion();

            // Join codes are unique among live sessions. ux_ makes a collision 409 Conflict rather than 500.
            entity.HasIndex(qs => qs.JoinCode)
                .IsUnique()
                .HasFilter("\"Status\" IN ('Waiting', 'Active')")
                .HasDatabaseName("ux_quiz_sessions_join_code");
        }
    }
}
