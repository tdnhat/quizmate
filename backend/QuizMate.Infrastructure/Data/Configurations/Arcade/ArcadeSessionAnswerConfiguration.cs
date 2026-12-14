using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Arcade.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Arcade;

public sealed class ArcadeSessionAnswerConfiguration : IEntityTypeConfiguration<ArcadeSessionAnswer>
{
    public void Configure(EntityTypeBuilder<ArcadeSessionAnswer> entity)
    {
        entity.ToTable("arcade_session_answer");

        entity.HasKey(x => x.Id).HasName("pk_arcade_session_answer");

        entity.Property(x => x.Id).HasColumnName("id");
        entity.Property(x => x.TurnId).HasColumnName("turn_id");
        entity.Property(x => x.RequestId).HasColumnName("request_id");
        entity.Property(x => x.Answer).HasColumnName("answer");
        entity.Property(x => x.IsCorrect).HasColumnName("is_correct");
        entity.Property(x => x.AnsweredAt).HasColumnName("answered_at");

        entity.HasOne<ArcadeSessionTurn>().WithOne(x => x.Answer)
            .HasForeignKey<ArcadeSessionAnswer>(x => x.TurnId)
            .OnDelete(DeleteBehavior.Cascade)
            .HasConstraintName("fk_arcade_session_answer_arcade_session_turn_turn_id");

        entity.HasIndex(x => x.TurnId).IsUnique()
            .HasDatabaseName("ux_arcade_session_answer_turn_id");
    }
}
