using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Quizzes
{
    public sealed class AnswerConfiguration : IEntityTypeConfiguration<Answer>
    {
        public void Configure(EntityTypeBuilder<Answer> entity)
        {
            entity.ToTable(table => table.HasCheckConstraint("ck_answers_index", "\"Index\" >= 0"));

            // Graded answers reference (Id, QuestionId), so the database rejects an answer recorded against another question.
            entity.HasAlternateKey(a => new { a.Id, a.QuestionId })
                .HasName("ak_answers_id_question_id");

            // Also serves the QuestionId foreign key.
            entity.HasIndex(a => new { a.QuestionId, a.Index })
                .HasDatabaseName("ix_answers_question_id_index");
        }
    }
}
