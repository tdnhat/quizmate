using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Arcade.Entities;
using QuizMate.Domain.Curriculum.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Arcade
{
    public sealed class ArcadeSessionConfiguration : IEntityTypeConfiguration<ArcadeSession>
    {
        public void Configure(EntityTypeBuilder<ArcadeSession> entity)
        {
            entity.ToTable("arcade_session");

            entity.HasKey(session => session.Id).HasName("pk_arcade_session");

            entity.Property(session => session.Id).HasColumnName("id");
            entity.Property(session => session.StudentId).HasColumnName("student_id");
            entity.Property(session => session.TopicId).HasColumnName("topic_id");
            entity.Property(session => session.IsReview).HasColumnName("is_review");
            entity.Property(session => session.StartedAt).HasColumnName("started_at");
            entity.Property(session => session.FinishedAt).HasColumnName("finished_at");

            entity.HasOne<AppUser>().WithMany()
                .HasForeignKey(session => session.StudentId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_arcade_session_asp_net_users_student_id");

            entity.HasOne<Topic>().WithMany()
                .HasForeignKey(session => session.TopicId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("fk_arcade_session_topic_topic_id");

            entity.HasIndex(session => session.StudentId)
                .HasDatabaseName("ix_arcade_session_student_id");

            entity.HasIndex(session => session.TopicId)
                .HasDatabaseName("ix_arcade_session_topic_id");
        }
    }
}
