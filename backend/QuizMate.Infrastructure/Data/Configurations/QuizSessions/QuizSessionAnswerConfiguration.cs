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
                table.HasCheckConstraint("ck_quiz_session_answers_earned_points", "\"EarnedPoints\" >= 0");
                table.HasCheckConstraint("ck_quiz_session_answers_time_taken", "\"TimeTaken\" >= INTERVAL '0'");
            });

            entity.Property(sessionAnswer => sessionAnswer.EarnedPoints)
                .HasPrecision(8, 2);

            entity.Property(sessionAnswer => sessionAnswer.SubmittedPayload)
                .HasColumnName("submitted_payload")
                .HasColumnType("jsonb")
                .IsRequired();

            entity.HasIndex(sessionAnswer => new { sessionAnswer.QuizSessionId, sessionAnswer.ParticipantId, sessionAnswer.QuestionId })
                .HasDatabaseName(UniqueAnswerIndex)
                .IsUnique();

            // Composite keys chain the row to one published copy: the session must pin QuizId as its PublishedId,
            // the question must belong to it,
            // the participant to the session, and the answer (when single-select) to the question.
            entity.HasIndex(sessionAnswer => new { sessionAnswer.QuizSessionId, sessionAnswer.QuizId })
                .HasDatabaseName("ix_quiz_session_answers_quiz_session_id_quiz_id");

            entity.HasOne<QuizSession>()
                .WithMany()
                .HasForeignKey(sessionAnswer => new { sessionAnswer.QuizSessionId, sessionAnswer.QuizId })
                .HasPrincipalKey(session => new { session.Id, session.PublishedId })
                .HasConstraintName("fk_quiz_session_answers_quiz_sessions_quiz_session_id_published_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(sessionAnswer => new { sessionAnswer.ParticipantId, sessionAnswer.QuizSessionId })
                .HasDatabaseName("ix_quiz_session_answers_participant_id_quiz_session_id");

            entity.HasOne(sessionAnswer => sessionAnswer.Participant)
                .WithMany(participant => participant.Answers)
                .HasForeignKey(sessionAnswer => new { sessionAnswer.ParticipantId, sessionAnswer.QuizSessionId })
                .HasPrincipalKey(participant => new { participant.Id, participant.QuizSessionId })
                .HasConstraintName("fk_quiz_session_answers_participants_participant_id_quiz_session_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(sessionAnswer => new { sessionAnswer.QuestionId, sessionAnswer.QuizId })
                .HasDatabaseName("ix_quiz_session_answers_question_id_quiz_id");

            // The question and answer keys are checked at commit, after a quiz cascade completes.
            entity.HasOne(sessionAnswer => sessionAnswer.Question)
                .WithMany()
                .HasForeignKey(sessionAnswer => new { sessionAnswer.QuestionId, sessionAnswer.QuizId })
                .HasPrincipalKey(question => new { question.Id, question.QuizId })
                .HasConstraintName("fk_quiz_session_answers_questions_question_id_quiz_id")
                .OnDelete(DeleteBehavior.NoAction);

            entity.HasIndex(sessionAnswer => new { sessionAnswer.AnswerId, sessionAnswer.QuestionId })
                .HasDatabaseName("ix_quiz_session_answers_answer_id_question_id");

            entity.HasOne(sessionAnswer => sessionAnswer.Answer)
                .WithMany()
                .HasForeignKey(sessionAnswer => new { sessionAnswer.AnswerId, sessionAnswer.QuestionId })
                .HasPrincipalKey(answer => new { answer.Id, answer.QuestionId })
                .HasConstraintName("fk_quiz_session_answers_answers_answer_id_question_id")
                .IsRequired(false)
                .OnDelete(DeleteBehavior.NoAction);
        }
    }
}
