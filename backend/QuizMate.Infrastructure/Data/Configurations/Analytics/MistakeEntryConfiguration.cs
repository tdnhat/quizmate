using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Analytics.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Data.Configurations.Analytics
{
    public sealed class MistakeEntryConfiguration : IEntityTypeConfiguration<MistakeEntry>
    {
        public void Configure(EntityTypeBuilder<MistakeEntry> entity)
        {
            entity.ToTable("mistake_entry", table => table.HasCheckConstraint(
                "ck_mistake_entry_cognitive_level",
                EnumCheckConstraint.In<CognitiveLevel>("cognitive_level")));

            entity.HasKey(entry => entry.Id)
                .HasName("pk_mistake_entry");

            entity.Property(entry => entry.Id).HasColumnName("id");
            entity.Property(entry => entry.StudentId).HasColumnName("student_id");
            entity.Property(entry => entry.QuizId).HasColumnName("quiz_id");
            entity.Property(entry => entry.QuestionId).HasColumnName("question_id");
            entity.Property(entry => entry.TopicId).HasColumnName("topic_id");

            entity.Property(entry => entry.CognitiveLevel)
                .HasColumnName("cognitive_level")
                .HasConversion<string>()
                .HasMaxLength(32)
                .IsRequired();

            entity.Property(entry => entry.WrongCount).HasColumnName("wrong_count");
            entity.Property(entry => entry.ConsecutiveCorrectCount).HasColumnName("consecutive_correct_count");
            entity.Property(entry => entry.IsResolved).HasColumnName("is_resolved");
            entity.Property(entry => entry.LastWrongAt).HasColumnName("last_wrong_at");
            entity.Property(entry => entry.ResolvedAt).HasColumnName("resolved_at");
            entity.Property(entry => entry.CreatedAt).HasColumnName("created_at");
            entity.Property(entry => entry.UpdatedAt).HasColumnName("updated_at");

            entity.HasOne(entry => entry.Student)
                .WithMany()
                .HasForeignKey(entry => entry.StudentId)
                .HasConstraintName("fk_mistake_entry_asp_net_users_student_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(entry => entry.Quiz)
                .WithMany()
                .HasForeignKey(entry => entry.QuizId)
                .HasConstraintName("fk_mistake_entry_quiz_quiz_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(entry => entry.Question)
                .WithMany()
                .HasForeignKey(entry => entry.QuestionId)
                .HasConstraintName("fk_mistake_entry_question_question_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(entry => entry.Topic)
                .WithMany()
                .HasForeignKey(entry => entry.TopicId)
                .HasConstraintName("fk_mistake_entry_topic_topic_id")
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasIndex(entry => new { entry.StudentId, entry.QuestionId })
                .IsUnique()
                .HasDatabaseName("ux_mistake_entry_student_question");

            entity.HasIndex(entry => new { entry.StudentId, entry.IsResolved })
                .HasDatabaseName("ix_mistake_entry_student_resolved");
        }
    }
}
