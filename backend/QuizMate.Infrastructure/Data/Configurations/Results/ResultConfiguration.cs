using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Results
{
    public sealed class ResultConfiguration : IEntityTypeConfiguration<Result>
    {
        public void Configure(EntityTypeBuilder<Result> entity)
        {
            entity.ToTable("result", table =>
            {
                table.HasCheckConstraint("ck_results_max_score", "\"MaxScore\" >= 0");
                table.HasCheckConstraint("ck_results_score", "\"Score\" BETWEEN 0 AND \"MaxScore\"");
                table.HasCheckConstraint(
                    "ck_results_source",
                    EnumCheckConstraint.In<ResultSource>("source"));
                table.HasCheckConstraint(
                    "ck_results_answer_counts",
                    "\"CorrectAnswersCount\" >= 0 AND \"IncorrectAnswersCount\" >= 0 AND \"UnansweredCount\" >= 0");
                table.HasCheckConstraint("ck_result_retry", "(source = 'Retry') = (retry_of_result_id IS NOT NULL) AND (retry_of_result_id IS NULL OR assignment_id IS NULL)");
                table.HasCheckConstraint("ck_results_time_taken", "\"TimeTaken\" >= 0");
            });

            entity.Property(result => result.Source)
                .HasColumnName("source")
                .HasConversion<string>()
                .HasMaxLength(32)
                .IsRequired();

            entity.Property(result => result.RetryOfResultId)
                .HasColumnName("retry_of_result_id");

            entity.HasIndex(result => new { result.RetryOfResultId, result.PublishedId })
                .HasDatabaseName("ix_result_retry_of_result_id_published_id");

            entity.HasOne<Result>()
                .WithMany()
                .HasForeignKey(result => new { result.RetryOfResultId, result.PublishedId })
                .HasPrincipalKey(result => new { result.Id, result.PublishedId })
                .HasConstraintName("fk_result_result_retry_of_result_id")
                .OnDelete(DeleteBehavior.NoAction);

            entity.Property(result => result.AssignmentId)
                .HasColumnName("assignment_id");

            entity.Property(result => result.AnalyticsProcessed)
                .HasColumnName("analytics_processed")
                .HasDefaultValue(false);

            entity.Property(result => result.Score)
                .HasPrecision(8, 2);

            entity.Property(result => result.MaxScore)
                .HasPrecision(8, 2);

            // PassRate is derived from Score and MaxScore.
            entity.Ignore(result => result.PassRate);

            // Result answers reference (Id, PublishedId) to keep their questions inside the graded published copy.
            entity.HasAlternateKey(result => new { result.Id, result.PublishedId })
                .HasName("ak_results_id_published_id");

            entity.HasIndex(result => new { result.QuizId, result.UserId })
                .HasDatabaseName("ix_results_quiz_id_user_id");

            entity.HasIndex(result => new { result.UserId, result.Id })
                .HasDatabaseName("ix_result_pending_analytics")
                .HasFilter("NOT analytics_processed");

            // The partial index above only covers unprocessed results, so lookups by user keep their own index.
            entity.HasIndex(result => result.UserId)
                .HasDatabaseName("IX_result_UserId");

            entity.HasIndex(result => result.PublishedId)
                .HasDatabaseName("ix_results_published_id");

            entity.HasIndex(result => new { result.AssignmentId, result.UserId })
                .HasDatabaseName("ix_result_assignment_user");

            entity.HasOne(result => result.Publication)
                .WithMany()
                .HasForeignKey(result => result.PublishedId)
                .HasConstraintName("fk_results_published_quiz")
                .OnDelete(DeleteBehavior.NoAction);
        }
    }
}
