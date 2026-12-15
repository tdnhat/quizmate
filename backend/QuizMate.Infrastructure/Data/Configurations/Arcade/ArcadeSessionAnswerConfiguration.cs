using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Arcade.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Arcade
{
    public sealed class ArcadeSessionAnswerConfiguration : IEntityTypeConfiguration<ArcadeSessionAnswer>
    {
        public void Configure(EntityTypeBuilder<ArcadeSessionAnswer> entity)
        {
            entity.ToTable("arcade_session_answer");

            entity.HasKey(answer => answer.Id).HasName("pk_arcade_session_answer");

            entity.Property(answer => answer.Id).HasColumnName("id");
            entity.Property(answer => answer.TurnId).HasColumnName("turn_id");
            entity.Property(answer => answer.RequestId).HasColumnName("request_id");
            entity.Property(answer => answer.Answer).HasColumnName("answer");
            entity.Property(answer => answer.IsCorrect).HasColumnName("is_correct");
            entity.Property(answer => answer.AnsweredAt).HasColumnName("answered_at");

            entity.HasOne<ArcadeSessionTurn>().WithOne(turn => turn.Answer)
                .HasForeignKey<ArcadeSessionAnswer>(answer => answer.TurnId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_arcade_session_answer_arcade_session_turn_turn_id");

            entity.HasIndex(answer => answer.TurnId).IsUnique()
                .HasDatabaseName("ux_arcade_session_answer_turn_id");
        }
    }
}
