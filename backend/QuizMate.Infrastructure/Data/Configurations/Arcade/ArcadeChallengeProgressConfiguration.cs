using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Arcade.Entities;
using QuizMate.Domain.Curriculum.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Arcade
{
    public sealed class ArcadeChallengeProgressConfiguration : IEntityTypeConfiguration<ArcadeChallengeProgress>
    {
        public void Configure(EntityTypeBuilder<ArcadeChallengeProgress> entity)
        {
            entity.ToTable("arcade_challenge_progress");

            entity.HasKey(progress => progress.Id).HasName("pk_arcade_challenge_progress");

            entity.Property(progress => progress.Id).HasColumnName("id");
            entity.Property(progress => progress.StudentId).HasColumnName("student_id");
            entity.Property(progress => progress.TopicId).HasColumnName("topic_id");
            entity.Property(progress => progress.ChallengeCode).HasColumnName("challenge_code");
            entity.Property(progress => progress.NeedsReview).HasColumnName("needs_review");
            entity.Property(progress => progress.LastPlayedAt).HasColumnName("last_played_at");

            entity.HasOne<AppUser>().WithMany()
                .HasForeignKey(progress => progress.StudentId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_arcade_challenge_progress_asp_net_users_student_id");

            entity.HasOne<Topic>().WithMany()
                .HasForeignKey(progress => progress.TopicId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("fk_arcade_challenge_progress_topic_topic_id");

            entity.HasIndex(progress => new { progress.StudentId, progress.TopicId, progress.ChallengeCode }).IsUnique()
                .HasDatabaseName("ux_arcade_challenge_progress_student_id_topic_id_challenge_code");

            entity.HasIndex(progress => progress.TopicId)
                .HasDatabaseName("ix_arcade_challenge_progress_topic_id");
        }
    }
}
