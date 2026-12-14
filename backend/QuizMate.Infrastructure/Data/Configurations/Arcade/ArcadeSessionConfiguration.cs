using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Arcade.Entities;
using QuizMate.Domain.Curriculum.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Arcade;

public sealed class ArcadeSessionConfiguration : IEntityTypeConfiguration<ArcadeSession>
{
    public void Configure(EntityTypeBuilder<ArcadeSession> entity)
    {
        entity.ToTable("arcade_session");

        entity.HasKey(x => x.Id).HasName("pk_arcade_session");

        entity.Property(x => x.Id).HasColumnName("id");
        entity.Property(x => x.StudentId).HasColumnName("student_id");
        entity.Property(x => x.TopicId).HasColumnName("topic_id");
        entity.Property(x => x.IsReview).HasColumnName("is_review");
        entity.Property(x => x.StartedAt).HasColumnName("started_at");
        entity.Property(x => x.FinishedAt).HasColumnName("finished_at");

        entity.HasOne<AppUser>().WithMany()
            .HasForeignKey(x => x.StudentId)
            .OnDelete(DeleteBehavior.Cascade)
            .HasConstraintName("fk_arcade_session_asp_net_users_student_id");

        entity.HasOne<Topic>().WithMany()
            .HasForeignKey(x => x.TopicId)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("fk_arcade_session_topic_topic_id");

        entity.HasIndex(x => x.StudentId)
            .HasDatabaseName("ix_arcade_session_student_id");

        entity.HasIndex(x => x.TopicId)
            .HasDatabaseName("ix_arcade_session_topic_id");
    }
}
