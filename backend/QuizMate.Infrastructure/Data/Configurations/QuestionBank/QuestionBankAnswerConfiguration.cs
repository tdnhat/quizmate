using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.QuestionBank.Entities;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.QuestionBank
{
    public sealed class QuestionBankAnswerConfiguration : IEntityTypeConfiguration<QuestionBankAnswer>
    {
        public void Configure(EntityTypeBuilder<QuestionBankAnswer> entity)
        {
            entity.ToTable("question_bank_answers", table =>
                table.HasCheckConstraint("ck_question_bank_answers_index", "\"index\" >= 0"));

            entity.HasKey(answer => answer.Id)
                .HasName("pk_question_bank_answers");

            entity.Property(answer => answer.Id).HasColumnName("id");
            entity.Property(answer => answer.QuestionBankItemId).HasColumnName("question_bank_item_id");
            entity.Property(answer => answer.Text).HasColumnName("text").IsRequired();

            entity.Property(answer => answer.MatchText)
                .HasColumnName("match_text")
                .HasMaxLength(Answer.MatchTextMaxLength);

            entity.Property(answer => answer.OrderIndex).HasColumnName("order_index");
            entity.Property(answer => answer.IsCorrect).HasColumnName("is_correct");
            entity.Property(answer => answer.Explanation).HasColumnName("explanation");
            entity.Property(answer => answer.Index).HasColumnName("index");

            entity.HasIndex(answer => new { answer.QuestionBankItemId, answer.Index })
                .HasDatabaseName("ix_question_bank_answers_item_index");
        }
    }
}
