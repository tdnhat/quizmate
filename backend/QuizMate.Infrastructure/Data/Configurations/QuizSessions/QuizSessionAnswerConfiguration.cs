using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.QuizSessions.Entities;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.QuizSessions
{
    public sealed class QuizSessionAnswerConfiguration : IEntityTypeConfiguration<QuizSessionAnswer>
    {
        internal const string UniqueAnswerIndex = "ux_quiz_session_answers_quiz_session_id_participant_id_question_id";

        public void Configure(EntityTypeBuilder<QuizSessionAnswer> entity)
        {
            entity.HasIndex(a => new { a.QuizSessionId, a.ParticipantId, a.QuestionId })
                .HasDatabaseName(UniqueAnswerIndex)
                .IsUnique();

            // The answer has no navigation to its session, so the key is declared here; the unique index above
            // starts with QuizSessionId and serves as its index.
            entity.HasOne<QuizSession>()
                .WithMany()
                .HasForeignKey(a => a.QuizSessionId)
                .OnDelete(DeleteBehavior.Cascade);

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
