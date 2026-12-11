using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Analytics.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Data.Configurations.Analytics
{
    public sealed class StudentTopicMasteryConfiguration : IEntityTypeConfiguration<StudentTopicMastery>
    {
        public void Configure(EntityTypeBuilder<StudentTopicMastery> entity)
        {
            entity.ToTable("student_topic_mastery", table =>
            {
                table.HasCheckConstraint(
                    "ck_student_topic_mastery_cognitive_level",
                    EnumCheckConstraint.In<CognitiveLevel>("cognitive_level"));
                table.HasCheckConstraint(
                    "ck_student_topic_mastery_score",
                    "\"mastery_score\" BETWEEN 0 AND 100");
            });

            entity.HasKey(mastery => mastery.Id)
                .HasName("pk_student_topic_mastery");

            entity.Property(mastery => mastery.Id).HasColumnName("id");
            entity.Property(mastery => mastery.StudentId).HasColumnName("student_id");
            entity.Property(mastery => mastery.SubjectId).HasColumnName("subject_id");
            entity.Property(mastery => mastery.TopicId).HasColumnName("topic_id");

            entity.Property(mastery => mastery.CognitiveLevel)
                .HasColumnName("cognitive_level")
                .HasConversion<string>()
                .HasMaxLength(32)
                .IsRequired();

            entity.Property(mastery => mastery.TotalAttempted).HasColumnName("total_attempted");
            entity.Property(mastery => mastery.TotalCorrect).HasColumnName("total_correct");

            entity.Property(mastery => mastery.WeightedScore)
                .HasColumnName("weighted_score")
                .HasPrecision(10, 2);

            entity.Property(mastery => mastery.MasteryScore)
                .HasColumnName("mastery_score")
                .HasPrecision(5, 2);

            entity.Property(mastery => mastery.LastPracticedAt).HasColumnName("last_practiced_at");
            entity.Property(mastery => mastery.CreatedAt).HasColumnName("created_at");
            entity.Property(mastery => mastery.UpdatedAt).HasColumnName("updated_at");

            entity.HasOne(mastery => mastery.Student)
                .WithMany()
                .HasForeignKey(mastery => mastery.StudentId)
                .HasConstraintName("fk_student_topic_mastery_asp_net_users_student_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(mastery => mastery.Subject)
                .WithMany()
                .HasForeignKey(mastery => mastery.SubjectId)
                .HasConstraintName("fk_student_topic_mastery_subject_subject_id")
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(mastery => mastery.Topic)
                .WithMany()
                .HasForeignKey(mastery => mastery.TopicId)
                .HasConstraintName("fk_student_topic_mastery_topic_topic_id")
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasIndex(mastery => new { mastery.StudentId, mastery.TopicId, mastery.CognitiveLevel })
                .IsUnique()
                .HasDatabaseName("ux_student_topic_mastery_student_topic_level");

            entity.HasIndex(mastery => new { mastery.StudentId, mastery.SubjectId })
                .HasDatabaseName("ix_student_topic_mastery_student_subject");
        }
    }
}
