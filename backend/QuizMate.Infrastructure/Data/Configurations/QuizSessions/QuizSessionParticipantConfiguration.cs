using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.QuizSessions.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.QuizSessions
{
    public sealed class QuizSessionParticipantConfiguration : IEntityTypeConfiguration<QuizSessionParticipant>
    {
        public void Configure(EntityTypeBuilder<QuizSessionParticipant> entity)
        {
            entity.HasOne(p => p.User)
                .WithMany()
                .HasForeignKey(p => p.UserId)
                .OnDelete(DeleteBehavior.NoAction);

            // ux_ indexes enforce a business rule; the unit of work reports a violation as 409 Conflict.
            // One participant per user and session: of two concurrent joins by the same user, one gets 409.
            entity.HasIndex(p => new { p.QuizSessionId, p.UserId })
                .IsUnique()
                .HasDatabaseName("ux_quiz_session_participants_quiz_session_id_user_id");

            entity.HasIndex(p => p.ConnectionId)
                .IsUnique()
                .HasDatabaseName("ux_quiz_session_participants_connection_id");
        }
    }
}
