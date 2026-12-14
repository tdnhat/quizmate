using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Arcade.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Arcade;

public sealed class ArcadeSessionTurnConfiguration : IEntityTypeConfiguration<ArcadeSessionTurn>
{
    public void Configure(EntityTypeBuilder<ArcadeSessionTurn> entity)
    {
        entity.ToTable("arcade_session_turn", table =>
        {
            table.HasCheckConstraint("ck_arcade_session_turn_position", "\"position\" >= 0");
        });

        entity.HasKey(x => x.Id).HasName("pk_arcade_session_turn");

        entity.Property(x => x.Id).HasColumnName("id");
        entity.Property(x => x.SessionId).HasColumnName("session_id");
        entity.Property(x => x.ChallengeId).HasColumnName("challenge_id");
        entity.Property(x => x.Position).HasColumnName("position");
        entity.Property(x => x.IsRetry).HasColumnName("is_retry");
        entity.Property(x => x.ChoiceOrder).HasColumnName("choice_order");

        entity.HasOne<ArcadeSession>().WithMany(x => x.Turns)
            .HasForeignKey(x => x.SessionId)
            .OnDelete(DeleteBehavior.Cascade)
            .HasConstraintName("fk_arcade_session_turn_arcade_session_session_id");

        entity.HasOne(x => x.Challenge).WithMany()
            .HasForeignKey(x => x.ChallengeId)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("fk_arcade_session_turn_arcade_challenge_challenge_id");

        entity.HasIndex(x => new { x.SessionId, x.Position }).IsUnique()
            .HasDatabaseName("ux_arcade_session_turn_session_id_position");

        entity.HasIndex(x => x.ChallengeId)
            .HasDatabaseName("ix_arcade_session_turn_challenge_id");
    }
}
