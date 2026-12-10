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

            entity.HasIndex(r => new { r.ResultId, r.QuestionId })
                .IsUnique()
                .HasDatabaseName("ux_result_answers_result_id_question_id");

            // Composite keys chain the row to one published copy: the result must pin QuizId as its PublishedId,
            // the question must belong to it, and the answer (when single-select) must belong to the question.
            entity.HasIndex(r => new { r.ResultId, r.QuizId })
                .HasDatabaseName("ix_result_answers_result_id_quiz_id");

            entity.HasOne(r => r.Result)
                .WithMany(r => r.ResultAnswers)
                .HasForeignKey(r => new { r.ResultId, r.QuizId })
                .HasPrincipalKey(r => new { r.Id, r.PublishedId })
                .HasConstraintName("fk_result_answers_results_result_id_published_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(r => new { r.QuestionId, r.QuizId })
                .HasDatabaseName("ix_result_answers_question_id_quiz_id");

            // NoAction prevents edits from deleting graded answers. The question and answer keys are
            // checked at commit (see OrderQuestionsAndEnforceAnswerOwnership), after a quiz cascade completes.
            entity.HasOne(r => r.Question)
                .WithMany()
                .HasForeignKey(r => new { r.QuestionId, r.QuizId })
                .HasPrincipalKey(q => new { q.Id, q.QuizId })
                .HasConstraintName("fk_result_answers_questions_question_id_quiz_id")
                .OnDelete(DeleteBehavior.NoAction);

            entity.HasIndex(r => new { r.AnswerId, r.QuestionId })
                .HasDatabaseName("ix_result_answers_answer_id_question_id");

            entity.HasOne(r => r.Answer)
                .WithMany()
                .HasForeignKey(r => new { r.AnswerId, r.QuestionId })
                .HasPrincipalKey(a => new { a.Id, a.QuestionId })
                .HasConstraintName("fk_result_answers_answers_answer_id_question_id")
                .IsRequired(false)
                .OnDelete(DeleteBehavior.NoAction);
        }
    }
}
