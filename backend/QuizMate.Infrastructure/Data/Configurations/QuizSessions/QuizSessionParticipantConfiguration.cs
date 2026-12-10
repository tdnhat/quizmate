using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.QuizSessions.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.QuizSessions
{
    public sealed class QuizSessionParticipantConfiguration : IEntityTypeConfiguration<QuizSessionParticipant>
    {
        public void Configure(EntityTypeBuilder<QuizSessionParticipant> entity)
        {
            // Score and display helpers are computed and not stored.
            entity.Ignore(p => p.Score);
            entity.Ignore(p => p.IsGuest);
            entity.Ignore(p => p.DisplayUserId);
            entity.Ignore(p => p.DisplayName);

            entity.Property(p => p.GuestName)
                .HasMaxLength(QuizSessionParticipant.MaxGuestNameLength);

            entity.HasOne(p => p.User)
                .WithMany()
                .HasForeignKey(p => p.UserId)
                .IsRequired(false)
                .OnDelete(DeleteBehavior.NoAction);

            // Session answers reference (Id, QuizSessionId), so the database rejects an answer filed under another session.
            entity.HasAlternateKey(p => new { p.Id, p.QuizSessionId })
                .HasName("ak_quiz_session_participants_id_quiz_session_id");

            entity.HasIndex(p => new { p.QuizSessionId, p.UserId })
                .IsUnique()
                .HasFilter("\"UserId\" IS NOT NULL")
                .HasDatabaseName("ux_quiz_session_participants_quiz_session_id_user_id");

            entity.HasIndex(p => new { p.QuizSessionId, p.GuestId })
                .IsUnique()
                .HasFilter("\"GuestId\" IS NOT NULL")
                .HasDatabaseName("ux_quiz_session_participants_quiz_session_id_guest_id");

            entity.HasIndex(p => p.ConnectionId)
                .IsUnique()
                .HasDatabaseName("ux_quiz_session_participants_connection_id");

            entity.ToTable("quiz_session_participant", table => table.HasCheckConstraint(
                "ck_quiz_session_participants_identity",
                "(\"UserId\" IS NOT NULL AND \"GuestId\" IS NULL) OR (\"UserId\" IS NULL AND \"GuestId\" IS NOT NULL AND \"GuestName\" IS NOT NULL AND length(btrim(\"GuestName\")) > 0)"));
        }
    }
}
