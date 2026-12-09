using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Quizzes
{
    public sealed class QuestionConfiguration : IEntityTypeConfiguration<Question>
    {
        public void Configure(EntityTypeBuilder<Question> entity)
        {
            // Question.Update rejects a question worth less than 1 point.
            // Question.Update also checks the type against Question.QuestionTypes.
            entity.ToTable(table =>
            {
                table.HasCheckConstraint("ck_questions_points", "\"Points\" >= 1");
                table.HasCheckConstraint(
                    "ck_questions_question_type",
                    $"\"QuestionType\" IN ({string.Join(", ", Question.QuestionTypes.Select(t => $"'{t}'"))})");
            });

            entity.HasMany(q => q.Answers)
                .WithOne(a => a.Question)
                .HasForeignKey(a => a.QuestionId)
                .OnDelete(DeleteBehavior.Cascade);
        }
    }
}
