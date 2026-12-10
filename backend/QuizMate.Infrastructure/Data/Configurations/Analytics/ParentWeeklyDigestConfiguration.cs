using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Analytics.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Analytics
{
    public sealed class ParentWeeklyDigestConfiguration : IEntityTypeConfiguration<ParentWeeklyDigest>
    {
        public void Configure(EntityTypeBuilder<ParentWeeklyDigest> entity)
        {
            entity.ToTable("parent_weekly_digest");

            entity.HasKey(digest => digest.Id)
                .HasName("pk_parent_weekly_digest");

            entity.Property(digest => digest.Id).HasColumnName("id");
            entity.Property(digest => digest.ParentId).HasColumnName("parent_id");
            entity.Property(digest => digest.StudentId).HasColumnName("student_id");
            entity.Property(digest => digest.WeekStartUtc).HasColumnName("week_start_utc");
            entity.Property(digest => digest.WeekEndUtc).HasColumnName("week_end_utc");
            entity.Property(digest => digest.TotalStudySeconds).HasColumnName("total_study_seconds");
            entity.Property(digest => digest.QuizzesCompleted).HasColumnName("quizzes_completed");
            entity.Property(digest => digest.AssignmentsCompleted).HasColumnName("assignments_completed");

            entity.Property(digest => digest.AveragePassRate)
                .HasColumnName("average_pass_rate")
                .HasPrecision(5, 2);

            entity.Property(digest => digest.SummaryJson)
                .HasColumnName("summary_json")
                .HasColumnType("jsonb")
                .IsRequired();

            entity.Property(digest => digest.IsRead).HasColumnName("is_read");
            entity.Property(digest => digest.CreatedAt).HasColumnName("created_at");

            entity.HasOne(digest => digest.Parent)
                .WithMany()
                .HasForeignKey(digest => digest.ParentId)
                .HasConstraintName("fk_parent_weekly_digest_asp_net_users_parent_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(digest => digest.Student)
                .WithMany()
                .HasForeignKey(digest => digest.StudentId)
                .HasConstraintName("fk_parent_weekly_digest_asp_net_users_student_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(digest => new { digest.ParentId, digest.StudentId, digest.WeekStartUtc })
                .IsUnique()
                .HasDatabaseName("ux_parent_weekly_digest_parent_student_week");
        }
    }
}
