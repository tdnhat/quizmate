using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Quizzes
{
    public sealed class QuizConfiguration : IEntityTypeConfiguration<Quiz>
    {
        public void Configure(EntityTypeBuilder<Quiz> entity)
        {
            entity.ToTable("quiz", table =>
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
                table.HasCheckConstraint(
                    "ck_quizzes_education_stage",
                    EnumCheckConstraint.In<EducationStage>("education_stage"));
                table.HasCheckConstraint("ck_quizzes_time_minutes", "\"TimeMinutes\" >= 0");
                // A published copy points at its authoring quiz and never at another copy.
                table.HasCheckConstraint("ck_quizzes_published_copy",
                    "(\"Status\" = 'PublishedCopy') = (original_quiz_id IS NOT NULL)"
                    + " AND (\"Status\" <> 'PublishedCopy' OR (published_id IS NULL AND published_on IS NOT NULL))");
            });

            entity.Property(quiz => quiz.EducationStage)
                .HasColumnName("education_stage")
                .HasConversion<string>()
                .HasMaxLength(32)
                .IsRequired();

            entity.Property(quiz => quiz.CurriculumId).HasColumnName("curriculum_id");
            entity.Property(quiz => quiz.GradeId).HasColumnName("grade_id");
            entity.Property(quiz => quiz.SubjectId).HasColumnName("subject_id");
            entity.Property(quiz => quiz.PrimaryTopicId).HasColumnName("primary_topic_id");

            entity.Property(quiz => quiz.ExamSettings)
                .HasColumnName("exam_settings")
                .HasColumnType("jsonb")
                .HasConversion(
                    value => System.Text.Json.JsonSerializer.Serialize(value, System.Text.Json.JsonSerializerOptions.Default),
                    json => System.Text.Json.JsonSerializer.Deserialize<ExamSettings>(json, System.Text.Json.JsonSerializerOptions.Default));

            entity.Property(quiz => quiz.Difficulty)
                .HasConversion<string>();

            entity.Property(quiz => quiz.Status)
                .HasConversion<string>();

            entity.Property(quiz => quiz.Version).HasColumnName("xmin").IsRowVersion();
            entity.Property(quiz => quiz.PublishedId).HasColumnName("published_id");
            entity.Property(quiz => quiz.PublishedOn).HasColumnName("published_on");
            entity.Property(quiz => quiz.OriginalQuizId).HasColumnName("original_quiz_id");
            entity.Property(quiz => quiz.HasUnpublishedChanges).HasColumnName("has_unpublished_changes");

            entity.HasOne(quiz => quiz.Curriculum)
                .WithMany()
                .HasForeignKey(quiz => quiz.CurriculumId)
                .HasConstraintName("fk_quizzes_curriculums_curriculum_id")
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(quiz => quiz.Grade)
                .WithMany()
                .HasForeignKey(quiz => quiz.GradeId)
                .HasConstraintName("fk_quizzes_grades_grade_id")
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(quiz => quiz.Subject)
                .WithMany()
                .HasForeignKey(quiz => quiz.SubjectId)
                .HasConstraintName("fk_quizzes_subjects_subject_id")
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(quiz => quiz.PrimaryTopic)
                .WithMany()
                .HasForeignKey(quiz => quiz.PrimaryTopicId)
                .HasConstraintName("fk_quizzes_topics_primary_topic_id")
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasIndex(quiz => new { quiz.SubjectId, quiz.EducationStage })
                .HasDatabaseName("ix_quizzes_subject_stage");

            entity.HasIndex(quiz => quiz.PrimaryTopicId)
                .HasDatabaseName("ix_quizzes_primary_topic_id");

            entity.HasIndex(quiz => quiz.PublishedId).HasDatabaseName("ix_quizzes_published_id");
            entity.HasOne(quiz => quiz.PublishedCopy)
                .WithMany()
                .HasForeignKey(quiz => quiz.PublishedId)
                .HasConstraintName("fk_quizzes_published_quiz")
                .OnDelete(DeleteBehavior.NoAction);

            // Deleting an authoring quiz deletes its published copies, and with them their questions.
            entity.HasIndex(quiz => quiz.OriginalQuizId).HasDatabaseName("ix_quizzes_original_quiz_id");
            entity.HasOne(quiz => quiz.OriginalQuiz)
                .WithMany()
                .HasForeignKey(quiz => quiz.OriginalQuizId)
                .HasConstraintName("fk_quizzes_original_quiz")
                .OnDelete(DeleteBehavior.Cascade);

            entity.Property(quiz => quiz.Title)
                .HasMaxLength(Quiz.TitleMaxLength);

            entity.HasMany(quiz => quiz.Results)
                .WithOne(result => result.Quiz)
                .HasForeignKey(result => result.QuizId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasMany(quiz => quiz.Questions)
                .WithOne(question => question.Quiz)
                .HasForeignKey(question => question.QuizId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(quiz => new { quiz.OwnerId, quiz.Status })
                .HasDatabaseName("ix_quizzes_owner_status");

            // Image cleanup matches LIKE '%/{publicId}.%', which only a trigram index can serve.
            entity.HasIndex(quiz => quiz.Thumbnail)
                .HasMethod("gin")
                .HasOperators("gin_trgm_ops")
                .HasDatabaseName("ix_quizzes_thumbnail_trgm");

            // Stored as text[] so a tag may contain commas and queries can filter by tag through the GIN index.
            entity.HasIndex(quiz => quiz.Tags)
                .HasMethod("gin")
                .HasDatabaseName("ix_quizzes_tags");
        }
    }
}
