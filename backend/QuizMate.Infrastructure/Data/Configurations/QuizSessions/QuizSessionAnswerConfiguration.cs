using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.QuizSessions
{
    public sealed class QuizSessionAnswerConfiguration : IEntityTypeConfiguration<QuizSessionAnswer>
    {
        public void Configure(EntityTypeBuilder<QuizSessionAnswer> entity)
        {
            entity.HasIndex(a => new { a.QuizSessionId, a.ParticipantId, a.QuestionId })
                .HasDatabaseName("ux_quiz_session_answers_quiz_session_id_participant_id_question_id")
                .IsUnique();

            entity.HasOne(a => a.Participant)
                .WithMany()
                .HasForeignKey(a => a.ParticipantId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(a => a.Question)
                .WithMany()
                .HasForeignKey(a => a.QuestionId)
                .OnDelete(DeleteBehavior.NoAction);

            entity.HasOne(a => a.Answer)
                .WithMany()
                .HasForeignKey(a => a.AnswerId)
                .OnDelete(DeleteBehavior.NoAction);
        }
    }
}
