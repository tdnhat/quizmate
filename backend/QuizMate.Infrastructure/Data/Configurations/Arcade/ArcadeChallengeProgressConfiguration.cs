using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Arcade.Entities;
using QuizMate.Domain.Curriculum.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Arcade;

public sealed class ArcadeChallengeProgressConfiguration : IEntityTypeConfiguration<ArcadeChallengeProgress>
{
    public void Configure(EntityTypeBuilder<ArcadeChallengeProgress> entity)
    {
        entity.ToTable("arcade_challenge_progress");

        entity.HasKey(x => x.Id).HasName("pk_arcade_challenge_progress");

        entity.Property(x => x.Id).HasColumnName("id");
        entity.Property(x => x.StudentId).HasColumnName("student_id");
        entity.Property(x => x.TopicId).HasColumnName("topic_id");
        entity.Property(x => x.ChallengeCode).HasColumnName("challenge_code");
        entity.Property(x => x.NeedsReview).HasColumnName("needs_review");
        entity.Property(x => x.LastPlayedAt).HasColumnName("last_played_at");

        entity.HasOne<AppUser>().WithMany()
            .HasForeignKey(x => x.StudentId)
            .OnDelete(DeleteBehavior.Cascade)
            .HasConstraintName("fk_arcade_challenge_progress_asp_net_users_student_id");

        entity.HasOne<Topic>().WithMany()
            .HasForeignKey(x => x.TopicId)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("fk_arcade_challenge_progress_topic_topic_id");

        entity.HasIndex(x => new { x.StudentId, x.TopicId, x.ChallengeCode }).IsUnique()
            .HasDatabaseName("ux_arcade_challenge_progress_student_id_topic_id_challenge_code");

        entity.HasIndex(x => x.TopicId)
            .HasDatabaseName("ix_arcade_challenge_progress_topic_id");
    }
}
