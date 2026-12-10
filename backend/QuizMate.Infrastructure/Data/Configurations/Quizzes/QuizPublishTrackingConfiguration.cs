using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Quizzes
{
    public sealed class QuizPublishTrackingConfiguration : IEntityTypeConfiguration<QuizPublishTracking>
    {
        public void Configure(EntityTypeBuilder<QuizPublishTracking> entity)
        {
            entity.ToTable("quiz_publish_trackings", table =>
            {
                table.HasCheckConstraint("ck_quiz_publish_trackings_status",
                    EnumCheckConstraint.In<QuizPublishStatus>("status"));
                table.HasCheckConstraint("ck_quiz_publish_trackings_outcome",
                    "status <> 'Succeeded' OR published_id IS NOT NULL");
            });

            entity.HasKey(tracking => tracking.Id)
                .HasName("pk_quiz_publish_trackings");

            entity.Property(tracking => tracking.Id)
                .HasColumnName("id")
                .UseIdentityByDefaultColumn();
            entity.Property(tracking => tracking.QuizId).HasColumnName("quiz_id");
            entity.Property(tracking => tracking.RequestedById).HasColumnName("requested_by_id");
            // xmin is a 32-bit unsigned value; bigint holds it without wrapping.
            entity.Property(tracking => tracking.ExpectedVersion)
                .HasColumnName("expected_version")
                .HasConversion<long>()
                .HasColumnType("bigint");
            entity.Property(tracking => tracking.ConnectionId)
                .HasColumnName("connection_id")
                .HasMaxLength(QuizPublishTracking.ConnectionIdMaxLength);
            entity.Property(tracking => tracking.JobId)
                .HasColumnName("job_id")
                .HasMaxLength(QuizPublishTracking.JobIdMaxLength);
            entity.Property(tracking => tracking.Status)
                .HasColumnName("status")
                .HasConversion<string>();
            entity.Property(tracking => tracking.PublishedId).HasColumnName("published_id");
            entity.Property(tracking => tracking.ErrorMessage)
                .HasColumnName("error_message")
                .HasMaxLength(QuizPublishTracking.ErrorMessageMaxLength);
            entity.Property(tracking => tracking.CreatedAt).HasColumnName("created_at");
            entity.Property(tracking => tracking.CompletedAt).HasColumnName("completed_at");

            entity.HasOne<Quiz>()
                .WithMany()
                .HasForeignKey(tracking => tracking.QuizId)
                .HasConstraintName("fk_quiz_publish_trackings_quizzes_quiz_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne<AppUser>()
                .WithMany()
                .HasForeignKey(tracking => tracking.RequestedById)
                .HasConstraintName("fk_quiz_publish_trackings_users_requested_by_id")
                .OnDelete(DeleteBehavior.Cascade);

            // The published copy is deleted with its quiz, which already removes this row.
            entity.HasOne<Quiz>()
                .WithMany()
                .HasForeignKey(tracking => tracking.PublishedId)
                .HasConstraintName("fk_quiz_publish_trackings_quizzes_published_id")
                .OnDelete(DeleteBehavior.NoAction);

            // A quiz has at most one publish in flight; a second request is a 409 Conflict.
            entity.HasIndex(tracking => tracking.QuizId)
                .IsUnique()
                .HasFilter("status = 'InProgress'")
                .HasDatabaseName("ux_quiz_publish_trackings_quiz_id_in_progress");

            entity.HasIndex(tracking => new { tracking.QuizId, tracking.CreatedAt })
                .HasDatabaseName("ix_quiz_publish_trackings_quiz_id_created_at");

            entity.HasIndex(tracking => tracking.RequestedById)
                .HasDatabaseName("ix_quiz_publish_trackings_requested_by_id");

            entity.HasIndex(tracking => tracking.PublishedId)
                .HasDatabaseName("ix_quiz_publish_trackings_published_id");
        }
    }
}
