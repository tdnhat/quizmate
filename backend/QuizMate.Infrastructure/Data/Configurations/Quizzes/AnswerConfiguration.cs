using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Quizzes
{
    public sealed class AnswerConfiguration : IEntityTypeConfiguration<Answer>
    {
        public void Configure(EntityTypeBuilder<Answer> entity)
        {
            entity.ToTable("answer", table => table.HasCheckConstraint("ck_answers_index", "\"Index\" >= 0"));

            entity.Property(answer => answer.MatchText)
                .HasColumnName("match_text")
                .HasMaxLength(Answer.MatchTextMaxLength);

            entity.Property(answer => answer.OrderIndex)
                .HasColumnName("order_index");

            // Graded answers reference (Id, QuestionId), so the database rejects an answer recorded against another question.
            entity.HasAlternateKey(answer => new { answer.Id, answer.QuestionId })
                .HasName("ak_answers_id_question_id");

            // Also serves the QuestionId foreign key.
            entity.HasIndex(answer => new { answer.QuestionId, answer.Index })
                .HasDatabaseName("ix_answers_question_id_index");
        }
    }
}
