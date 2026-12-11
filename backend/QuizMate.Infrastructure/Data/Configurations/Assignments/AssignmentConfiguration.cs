using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Assignments.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Data.Configurations.Assignments
{
    public sealed class AssignmentConfiguration : IEntityTypeConfiguration<Assignment>
    {
        public void Configure(EntityTypeBuilder<Assignment> entity)
        {
            entity.ToTable("assignment", table =>
            {
                table.HasCheckConstraint(
                    "ck_assignment_target_type",
                    EnumCheckConstraint.In<AssignmentTargetType>("target_type"));
                table.HasCheckConstraint(
                    "ck_assignment_mode",
                    EnumCheckConstraint.In<AssignmentMode>("mode"));
                table.HasCheckConstraint(
                    "ck_assignment_status",
                    EnumCheckConstraint.In<AssignmentStatus>("status"));
                table.HasCheckConstraint(
                    "ck_assignment_max_attempts",
                    "\"max_attempts\" IS NULL OR \"max_attempts\" >= 1");
            });

            entity.HasKey(assignment => assignment.Id)
                .HasName("pk_assignment");

            entity.Property(assignment => assignment.Id).HasColumnName("id");
            entity.Property(assignment => assignment.ClassroomId).HasColumnName("classroom_id");
            entity.Property(assignment => assignment.QuizId).HasColumnName("quiz_id");
            entity.Property(assignment => assignment.PublishedId).HasColumnName("published_id");
            entity.Property(assignment => assignment.CreatedById).HasColumnName("created_by_id");

            entity.Property(assignment => assignment.Title)
                .HasColumnName("title")
                .HasMaxLength(Assignment.TitleMaxLength)
                .IsRequired();

            entity.Property(assignment => assignment.Instructions)
                .HasColumnName("instructions")
                .HasMaxLength(Assignment.InstructionsMaxLength);

            entity.Property(assignment => assignment.TargetType)
                .HasColumnName("target_type")
                .HasConversion<string>()
                .HasMaxLength(32)
                .IsRequired();

            entity.Property(assignment => assignment.TargetGroupId).HasColumnName("target_group_id");
            entity.Property(assignment => assignment.TargetStudentIds).HasColumnName("target_student_ids");

            entity.Property(assignment => assignment.Mode)
                .HasColumnName("mode")
                .HasConversion<string>()
                .HasMaxLength(32)
                .IsRequired();

            entity.Property(assignment => assignment.Status)
                .HasColumnName("status")
                .HasConversion<string>()
                .HasMaxLength(32)
                .IsRequired();

            entity.Property(assignment => assignment.StartAt).HasColumnName("start_at");
            entity.Property(assignment => assignment.DueAt).HasColumnName("due_at");
            entity.Property(assignment => assignment.MaxAttempts).HasColumnName("max_attempts");
            entity.Property(assignment => assignment.ShuffleQuestions).HasColumnName("shuffle_questions");
            entity.Property(assignment => assignment.ShuffleAnswers).HasColumnName("shuffle_answers");
            entity.Property(assignment => assignment.ShowCorrectAnswersAfterDue).HasColumnName("show_correct_answers_after_due");
            entity.Property(assignment => assignment.CreatedAt).HasColumnName("created_at");
            entity.Property(assignment => assignment.UpdatedAt).HasColumnName("updated_at");

            entity.HasOne(assignment => assignment.Classroom)
                .WithMany()
                .HasForeignKey(assignment => assignment.ClassroomId)
                .HasConstraintName("fk_assignment_classroom_classroom_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(assignment => assignment.Quiz)
                .WithMany()
                .HasForeignKey(assignment => assignment.QuizId)
                .HasConstraintName("fk_assignment_quiz_quiz_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(assignment => assignment.Publication)
                .WithMany()
                .HasForeignKey(assignment => assignment.PublishedId)
                .HasConstraintName("fk_assignment_quiz_published_id")
                .OnDelete(DeleteBehavior.NoAction);

            entity.HasOne(assignment => assignment.CreatedBy)
                .WithMany()
                .HasForeignKey(assignment => assignment.CreatedById)
                .HasConstraintName("fk_assignment_asp_net_users_created_by_id")
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(assignment => assignment.TargetGroup)
                .WithMany()
                .HasForeignKey(assignment => assignment.TargetGroupId)
                .HasConstraintName("fk_assignment_classroom_group_target_group_id")
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasMany(assignment => assignment.Results)
                .WithOne()
                .HasForeignKey(result => result.AssignmentId)
                .HasConstraintName("fk_result_assignment_assignment_id")
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasIndex(assignment => new { assignment.ClassroomId, assignment.Status })
                .HasDatabaseName("ix_assignment_classroom_status");

            entity.HasIndex(assignment => assignment.TargetStudentIds)
                .HasMethod("gin")
                .HasDatabaseName("ix_assignment_target_student_ids");
        }
    }
}
