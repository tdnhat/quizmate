using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Results
{
    public sealed class ResultAnswerConfiguration : IEntityTypeConfiguration<ResultAnswer>
    {
        public void Configure(EntityTypeBuilder<ResultAnswer> entity)
        {
            entity.HasIndex(r => new { r.ResultId, r.QuestionId })
                .IsUnique()
                .HasDatabaseName("ux_result_answers_result_id_question_id");

            entity.HasOne(r => r.Result)
                .WithMany(r => r.ResultAnswers)
                .HasForeignKey(r => r.ResultId)
                .OnDelete(DeleteBehavior.Cascade);

            // NoAction prevents edits from deleting graded answers. The DeferGradedAnswerForeignKeys
            // migration checks these keys at commit, after the quiz cascade completes.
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
