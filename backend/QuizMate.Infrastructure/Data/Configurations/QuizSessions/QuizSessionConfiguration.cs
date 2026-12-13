using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.QuizSessions.Entities;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Data.Configurations.QuizSessions
{
    public sealed class QuizSessionConfiguration : IEntityTypeConfiguration<QuizSession>
    {
        public void Configure(EntityTypeBuilder<QuizSession> entity)
        {
            // Session answers reference (Id, PublishedId) to keep their questions inside the session's published copy.
            entity.HasAlternateKey(qs => new { qs.Id, qs.PublishedId })
                .HasName("ak_quiz_sessions_id_published_id");

            entity.HasOne(qs => qs.Quiz)
                .WithMany()
                .HasForeignKey(qs => qs.QuizId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(qs => qs.Host)
                .WithMany()
                .HasForeignKey(qs => qs.HostId)
                .OnDelete(DeleteBehavior.NoAction);

            entity.HasMany(qs => qs.Participants)
                .WithOne(participant => participant.QuizSession)
                .HasForeignKey(participant => participant.QuizSessionId)
                .OnDelete(DeleteBehavior.Cascade);

            // Stored by name; the check keeps bulk updates such as CompleteAbandonedAsync to the enum's members.
            entity.Property(qs => qs.Status)
                .HasConversion<string>();

            entity.Property(qs => qs.AnalyticsProcessed)
                .HasColumnName("analytics_processed")
                .HasDefaultValue(false);

            entity.Property(qs => qs.ClassroomId)
                .HasColumnName("classroom_id");

            entity.Property(qs => qs.CurrentQuestionStartedAt)
                .HasColumnName("current_question_started_at");

            entity.HasOne(qs => qs.Classroom)
                .WithMany()
                .HasForeignKey(qs => qs.ClassroomId)
                .HasConstraintName("fk_quiz_session_classroom_classroom_id")
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasIndex(qs => qs.ClassroomId)
                .HasDatabaseName("ix_quiz_session_classroom_id");

            entity.HasIndex(session => session.QuizId);
            entity.HasIndex(session => session.PublishedId)
                .HasDatabaseName("ix_quiz_sessions_published_id");

            entity.HasOne(session => session.Publication)
                .WithMany()
                .HasForeignKey(session => session.PublishedId)
                .HasConstraintName("fk_quiz_sessions_published_quiz")
                .OnDelete(DeleteBehavior.NoAction);

            // CurrentQuestionIndex is -1 before the first question.
            entity.ToTable("quiz_session", table =>
            {
                table.HasCheckConstraint(
                    "ck_quiz_sessions_status",
                    EnumCheckConstraint.In<QuizSessionStatus>(nameof(QuizSession.Status)));
                table.HasCheckConstraint("ck_quiz_sessions_current_question_index", "\"CurrentQuestionIndex\" >= -1");
            });

            // xmin detects races between host actions and the abandoned-session cleanup job.
            entity.Property<uint>("xmin")
                .IsRowVersion();

            entity.HasIndex(qs => qs.JoinCode)
                .IsUnique()
                .HasFilter($"\"Status\" IN ('{nameof(QuizSessionStatus.Waiting)}', '{nameof(QuizSessionStatus.Active)}')")
                .HasDatabaseName("ux_quiz_sessions_join_code");
        }
    }
}
