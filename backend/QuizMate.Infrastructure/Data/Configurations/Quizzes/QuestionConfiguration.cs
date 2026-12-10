using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Data.Configurations.Quizzes
{
    public sealed class QuestionConfiguration : IEntityTypeConfiguration<Question>
    {
        public void Configure(EntityTypeBuilder<Question> entity)
        {
            entity.ToTable(table =>
            {
                table.HasCheckConstraint("ck_questions_points", "\"Points\" >= 1");
                table.HasCheckConstraint(
                    "ck_questions_question_type",
                    EnumCheckConstraint.In<QuestionType>(nameof(Question.QuestionType)));
                table.HasCheckConstraint("ck_questions_index", "\"Index\" >= 0");
                table.HasCheckConstraint(
                    "ck_questions_time_limit_seconds",
                    $"\"TimeLimitSeconds\" IS NULL OR (\"TimeLimitSeconds\" BETWEEN {Question.MinTimeLimitSeconds} AND {Question.MaxTimeLimitSeconds})");
            });

            // Graded answers reference (Id, QuizId) to keep the question inside the published copy they graded.
            entity.HasAlternateKey(q => new { q.Id, q.QuizId })
                .HasName("ak_questions_id_quiz_id");

            // Also serves the QuizId foreign key.
            entity.HasIndex(q => new { q.QuizId, q.Index })
                .HasDatabaseName("ix_questions_quiz_id_index");

            entity.Property(q => q.QuestionType)
                .HasConversion<string>();

            entity.HasMany(q => q.Answers)
                .WithOne(a => a.Question)
                .HasForeignKey(a => a.QuestionId)
                .OnDelete(DeleteBehavior.Cascade);
        }
    }
}
