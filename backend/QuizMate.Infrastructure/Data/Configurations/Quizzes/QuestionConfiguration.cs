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
            });

            entity.Property(q => q.QuestionType)
                .HasConversion<string>();

            entity.HasMany(q => q.Answers)
                .WithOne(a => a.Question)
                .HasForeignKey(a => a.QuestionId)
                .OnDelete(DeleteBehavior.Cascade);
        }
    }
}
