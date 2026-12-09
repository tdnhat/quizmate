using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Results
{
    public sealed class ResultAnswerConfiguration : IEntityTypeConfiguration<ResultAnswer>
    {
        public void Configure(EntityTypeBuilder<ResultAnswer> entity)
        {
            // One answer per question in an attempt; Result.Submit rejects a repeated question with 400 first.
            entity.HasIndex(r => new { r.ResultId, r.QuestionId })
                .IsUnique()
                .HasDatabaseName("ux_result_answers_result_id_question_id");

            entity.HasOne(r => r.Result)
                .WithMany(r => r.ResultAnswers)
                .HasForeignKey(r => r.ResultId)
                .OnDelete(DeleteBehavior.Cascade);

            // Editing a quiz must not silently drop graded answers, so these stay NoAction. Deleting the whole
            // quiz still works: PostgreSQL checks NoAction keys at the end of the statement, after the cascade
            // from the quiz through its results has removed these rows.

            entity.HasOne(r => r.Question)
                .WithMany()
                .HasForeignKey(r => r.QuestionId)
                .OnDelete(DeleteBehavior.NoAction);

            entity.HasOne(r => r.Answer)
                .WithMany()
                .HasForeignKey(r => r.AnswerId)
                .OnDelete(DeleteBehavior.NoAction);
        }
    }
}
