using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Results
{
    public sealed class ResultAnswerConfiguration : IEntityTypeConfiguration<ResultAnswer>
    {
        public void Configure(EntityTypeBuilder<ResultAnswer> entity)
        {
            entity.ToTable("result_answer", table => table.HasCheckConstraint("ck_result_answers_earned_points", "\"EarnedPoints\" >= 0"));

            entity.Property(answer => answer.EarnedPoints)
                .HasPrecision(8, 2);

            entity.Property(answer => answer.SubmittedPayload)
                .HasColumnName("submitted_payload")
                .HasColumnType("jsonb")
                .IsRequired();

            entity.HasIndex(resultAnswer => new { resultAnswer.ResultId, resultAnswer.QuestionId })
                .IsUnique()
                .HasDatabaseName("ux_result_answers_result_id_question_id");

            // Composite keys chain the row to one published copy: the result must pin QuizId as its PublishedId,
            // the question must belong to it, and the answer (when single-select) must belong to the question.
            entity.HasIndex(resultAnswer => new { resultAnswer.ResultId, resultAnswer.QuizId })
                .HasDatabaseName("ix_result_answers_result_id_quiz_id");

            entity.HasOne(resultAnswer => resultAnswer.Result)
                .WithMany(resultAnswer => resultAnswer.ResultAnswers)
                .HasForeignKey(resultAnswer => new { resultAnswer.ResultId, resultAnswer.QuizId })
                .HasPrincipalKey(resultAnswer => new { resultAnswer.Id, resultAnswer.PublishedId })
                .HasConstraintName("fk_result_answers_results_result_id_published_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(resultAnswer => new { resultAnswer.QuestionId, resultAnswer.QuizId })
                .HasDatabaseName("ix_result_answers_question_id_quiz_id");

            // NoAction prevents edits from deleting graded answers. The question and answer keys are
            // checked at commit (see OrderQuestionsAndEnforceAnswerOwnership), after a quiz cascade completes.
            entity.HasOne(resultAnswer => resultAnswer.Question)
                .WithMany()
                .HasForeignKey(resultAnswer => new { resultAnswer.QuestionId, resultAnswer.QuizId })
                .HasPrincipalKey(question => new { question.Id, question.QuizId })
                .HasConstraintName("fk_result_answers_questions_question_id_quiz_id")
                .OnDelete(DeleteBehavior.NoAction);

            entity.HasIndex(resultAnswer => new { resultAnswer.AnswerId, resultAnswer.QuestionId })
                .HasDatabaseName("ix_result_answers_answer_id_question_id");

            entity.HasOne(resultAnswer => resultAnswer.Answer)
                .WithMany()
                .HasForeignKey(resultAnswer => new { resultAnswer.AnswerId, resultAnswer.QuestionId })
                .HasPrincipalKey(answer => new { answer.Id, answer.QuestionId })
                .HasConstraintName("fk_result_answers_answers_answer_id_question_id")
                .IsRequired(false)
                .OnDelete(DeleteBehavior.NoAction);
        }
    }
}
