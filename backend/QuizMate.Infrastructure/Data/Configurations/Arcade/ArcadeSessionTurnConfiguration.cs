using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Arcade.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Arcade
{
    public sealed class ArcadeSessionTurnConfiguration : IEntityTypeConfiguration<ArcadeSessionTurn>
    {
        public void Configure(EntityTypeBuilder<ArcadeSessionTurn> entity)
        {
            entity.ToTable("arcade_session_turn", table =>
            {
                table.HasCheckConstraint("ck_arcade_session_turn_position", "\"position\" >= 0");
            });

            entity.HasKey(turn => turn.Id).HasName("pk_arcade_session_turn");

            entity.Property(turn => turn.Id).HasColumnName("id");
            entity.Property(turn => turn.SessionId).HasColumnName("session_id");
            entity.Property(turn => turn.ChallengeId).HasColumnName("challenge_id");
            entity.Property(turn => turn.Position).HasColumnName("position");
            entity.Property(turn => turn.IsRetry).HasColumnName("is_retry");
            entity.Property(turn => turn.ChoiceOrder).HasColumnName("choice_order");

            entity.HasOne<ArcadeSession>().WithMany(session => session.Turns)
                .HasForeignKey(turn => turn.SessionId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_arcade_session_turn_arcade_session_session_id");

            entity.HasOne(turn => turn.Challenge).WithMany()
                .HasForeignKey(turn => turn.ChallengeId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("fk_arcade_session_turn_arcade_challenge_challenge_id");

            entity.HasIndex(turn => new { turn.SessionId, turn.Position }).IsUnique()
                .HasDatabaseName("ux_arcade_session_turn_session_id_position");

            entity.HasIndex(turn => turn.ChallengeId)
                .HasDatabaseName("ix_arcade_session_turn_challenge_id");
        }
    }
}
