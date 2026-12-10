using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Results
{
    public sealed class ResultConfiguration : IEntityTypeConfiguration<Result>
    {
        public void Configure(EntityTypeBuilder<Result> entity)
        {
            entity.ToTable(table =>
            {
                table.HasCheckConstraint("ck_results_max_score", "\"MaxScore\" >= 0");
                table.HasCheckConstraint("ck_results_score", "\"Score\" BETWEEN 0 AND \"MaxScore\"");
                table.HasCheckConstraint(
                    "ck_results_answer_counts",
                    "\"CorrectAnswersCount\" >= 0 AND \"IncorrectAnswersCount\" >= 0 AND \"UnansweredCount\" >= 0");
                table.HasCheckConstraint("ck_results_time_taken", "\"TimeTaken\" >= 0");
            });

            // PassRate is derived from Score and MaxScore.
            entity.Ignore(r => r.PassRate);

            // Result answers reference (Id, QuizId) to keep their questions inside the result's quiz.
            entity.HasAlternateKey(r => new { r.Id, r.QuizId })
                .HasName("ak_results_id_quiz_id");

            entity.HasIndex(r => new { r.QuizId, r.AppUserId })
                .HasDatabaseName("ix_results_quiz_id_app_user_id");
        }
    }
}
