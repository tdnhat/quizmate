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
            entity.ToTable("quiz_session_answer", table =>
            {
                table.HasCheckConstraint("ck_quiz_session_answers_points_earned", "\"PointsEarned\" >= 0");
                table.HasCheckConstraint("ck_quiz_session_answers_time_taken", "\"TimeTaken\" >= INTERVAL '0'");
            });

            entity.HasIndex(a => new { a.QuizSessionId, a.ParticipantId, a.QuestionId })
                .HasDatabaseName(UniqueAnswerIndex)
                .IsUnique();

            // Composite keys chain the row to one published copy: the session must pin QuizId as its PublishedId,
            // the question must belong to it,
            // the participant to the session, and the answer to the question.
            entity.HasIndex(a => new { a.QuizSessionId, a.QuizId })
                .HasDatabaseName("ix_quiz_session_answers_quiz_session_id_quiz_id");

            entity.HasOne<QuizSession>()
                .WithMany()
                .HasForeignKey(a => new { a.QuizSessionId, a.QuizId })
                .HasPrincipalKey(s => new { s.Id, s.PublishedId })
                .HasConstraintName("fk_quiz_session_answers_quiz_sessions_quiz_session_id_published_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(a => new { a.ParticipantId, a.QuizSessionId })
                .HasDatabaseName("ix_quiz_session_answers_participant_id_quiz_session_id");

            entity.HasOne(a => a.Participant)
                .WithMany(p => p.Answers)
                .HasForeignKey(a => new { a.ParticipantId, a.QuizSessionId })
                .HasPrincipalKey(p => new { p.Id, p.QuizSessionId })
                .HasConstraintName("fk_quiz_session_answers_participants_participant_id_quiz_session_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(a => new { a.QuestionId, a.QuizId })
                .HasDatabaseName("ix_quiz_session_answers_question_id_quiz_id");

            // The question and answer keys are checked at commit, after a quiz cascade completes.
            entity.HasOne(a => a.Question)
                .WithMany()
                .HasForeignKey(a => new { a.QuestionId, a.QuizId })
                .HasPrincipalKey(q => new { q.Id, q.QuizId })
                .HasConstraintName("fk_quiz_session_answers_questions_question_id_quiz_id")
                .OnDelete(DeleteBehavior.NoAction);

            entity.HasIndex(a => new { a.AnswerId, a.QuestionId })
                .HasDatabaseName("ix_quiz_session_answers_answer_id_question_id");

            entity.HasOne(a => a.Answer)
                .WithMany()
                .HasForeignKey(a => new { a.AnswerId, a.QuestionId })
                .HasPrincipalKey(answer => new { answer.Id, answer.QuestionId })
                .HasConstraintName("fk_quiz_session_answers_answers_answer_id_question_id")
                .OnDelete(DeleteBehavior.NoAction);
        }
    }
}
