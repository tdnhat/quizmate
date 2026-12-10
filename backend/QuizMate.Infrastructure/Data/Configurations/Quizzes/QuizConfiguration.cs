using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Data.Configurations.Quizzes
{
    public sealed class QuizConfiguration : IEntityTypeConfiguration<Quiz>
    {
        public void Configure(EntityTypeBuilder<Quiz> entity)
        {
            entity.ToTable("Quizzes", table =>
            {
                table.HasCheckConstraint(
                    "ck_quizzes_passing_score",
                    $"\"PassingScore\" BETWEEN {Quiz.MinPassingScore} AND {Quiz.MaxPassingScore}");
                table.HasCheckConstraint(
                    "ck_quizzes_difficulty",
                    EnumCheckConstraint.In<QuizDifficulty>(nameof(Quiz.Difficulty)));
                table.HasCheckConstraint(
                    "ck_quizzes_status",
                    EnumCheckConstraint.In<QuizStatus>(nameof(Quiz.Status)));
                table.HasCheckConstraint("ck_quizzes_time_minutes", "\"TimeMinutes\" >= 0");
                // A published copy points at its authoring quiz and never at another copy.
                table.HasCheckConstraint("ck_quizzes_published_copy",
                    "(\"Status\" = 'PublishedCopy') = (original_quiz_id IS NOT NULL)"
                    + " AND (\"Status\" <> 'PublishedCopy' OR (published_id IS NULL AND published_on IS NOT NULL))");
            });

            entity.Property(q => q.Difficulty)
                .HasConversion<string>();

            entity.Property(q => q.Status)
                .HasConversion<string>();

            entity.Property(q => q.Version).HasColumnName("xmin").IsRowVersion();
            entity.Property(q => q.PublishedId).HasColumnName("published_id");
            entity.Property(q => q.PublishedOn).HasColumnName("published_on");
            entity.Property(q => q.OriginalQuizId).HasColumnName("original_quiz_id");
            entity.Property(q => q.HasUnpublishedChanges).HasColumnName("has_unpublished_changes");

            entity.HasIndex(q => q.PublishedId).HasDatabaseName("ix_quizzes_published_id");
            entity.HasOne(q => q.PublishedQuiz)
                .WithMany()
                .HasForeignKey(q => q.PublishedId)
                .HasConstraintName("fk_quizzes_published_quiz")
                .OnDelete(DeleteBehavior.NoAction);

            // Deleting an authoring quiz deletes its published copies, and with them their questions.
            entity.HasIndex(q => q.OriginalQuizId).HasDatabaseName("ix_quizzes_original_quiz_id");
            entity.HasOne(q => q.OriginalQuiz)
                .WithMany()
                .HasForeignKey(q => q.OriginalQuizId)
                .HasConstraintName("fk_quizzes_original_quiz")
                .OnDelete(DeleteBehavior.Cascade);

            entity.Property(q => q.Title)
                .HasMaxLength(Quiz.TitleMaxLength);

            entity.HasMany(q => q.Results)
                .WithOne(r => r.Quiz)
                .HasForeignKey(r => r.QuizId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasMany(q => q.Questions)
                .WithOne(question => question.Quiz)
                .HasForeignKey(question => question.QuizId)
                .OnDelete(DeleteBehavior.Cascade);

            // Published copies repeat their quiz's slug; only authoring quizzes must be unique.
            entity.HasIndex(q => q.Slug)
                .IsUnique()
                .HasFilter("\"Status\" <> 'PublishedCopy'")
                .HasDatabaseName("ux_quizzes_slug");

            entity.HasIndex(q => new { q.AppUserId, q.Status })
                .HasDatabaseName("ix_quizzes_owner_status");

            // Stored as text[] so a tag may contain commas and queries can filter by tag through the GIN index.
            entity.HasIndex(q => q.Tags)
                .HasMethod("gin")
                .HasDatabaseName("ix_quizzes_tags");
        }
    }
}
