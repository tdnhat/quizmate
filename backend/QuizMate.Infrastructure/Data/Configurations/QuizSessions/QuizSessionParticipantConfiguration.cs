using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.QuizSessions.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.QuizSessions
{
    public sealed class QuizSessionParticipantConfiguration : IEntityTypeConfiguration<QuizSessionParticipant>
    {
        public void Configure(EntityTypeBuilder<QuizSessionParticipant> entity)
        {
            // Score is the sum of the participant's answers and is not stored.
            entity.Ignore(p => p.Score);

            entity.HasOne(p => p.User)
                .WithMany()
                .HasForeignKey(p => p.UserId)
                .OnDelete(DeleteBehavior.NoAction);

            // Session answers reference (Id, QuizSessionId), so the database rejects an answer filed under another session.
            entity.HasAlternateKey(p => new { p.Id, p.QuizSessionId })
                .HasName("ak_quiz_session_participants_id_quiz_session_id");

            entity.HasIndex(p => new { p.QuizSessionId, p.UserId })
                .IsUnique()
                .HasDatabaseName("ux_quiz_session_participants_quiz_session_id_user_id");

            entity.HasIndex(p => p.ConnectionId)
                .IsUnique()
                .HasDatabaseName("ux_quiz_session_participants_connection_id");
        }
    }
}
