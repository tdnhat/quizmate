using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Quizzes
{
    public sealed class QuestionConfiguration : IEntityTypeConfiguration<Question>
    {
        public void Configure(EntityTypeBuilder<Question> entity)
        {
            entity.ToTable("question", table =>
            {
                table.HasCheckConstraint("ck_questions_points", "\"Points\" >= 1");
                table.HasCheckConstraint(
                    "ck_questions_question_type",
                    EnumCheckConstraint.In<QuestionType>(nameof(Question.QuestionType)));
                table.HasCheckConstraint(
                    "ck_questions_cognitive_level",
                    EnumCheckConstraint.In<CognitiveLevel>("cognitive_level"));
                table.HasCheckConstraint(
                    "ck_questions_content_format",
                    EnumCheckConstraint.In<ContentFormat>("content_format"));
                table.HasCheckConstraint("ck_questions_index", "\"Index\" >= 0");
                table.HasCheckConstraint(
                    "ck_questions_time_limit_seconds",
                    $"\"TimeLimitSeconds\" IS NULL OR (\"TimeLimitSeconds\" BETWEEN {Question.MinTimeLimitSeconds} AND {Question.MaxTimeLimitSeconds})");
            });

            // Graded answers reference (Id, QuizId) to keep the question inside the published copy they graded.
            entity.HasAlternateKey(question => new { question.Id, question.QuizId })
                .HasName("ak_questions_id_quiz_id");

            // Also serves the QuizId foreign key.
            entity.HasIndex(question => new { question.QuizId, question.Index })
                .HasDatabaseName("ix_questions_quiz_id_index");

            // Image cleanup matches LIKE '%/{publicId}.%', which only a trigram index can serve.
            entity.HasIndex(question => question.ImageUrl)
                .HasMethod("gin")
                .HasOperators("gin_trgm_ops")
                .HasDatabaseName("ix_questions_image_url_trgm");

            entity.Property(question => question.QuestionType)
                .HasConversion<string>();

            entity.Property(question => question.TopicId)
                .HasColumnName("topic_id");

            entity.Property(question => question.CognitiveLevel)
                .HasColumnName("cognitive_level")
                .HasConversion<string>()
                .HasMaxLength(32)
                .IsRequired();

            entity.Property(question => question.ContentFormat)
                .HasColumnName("content_format")
                .HasConversion<string>()
                .HasMaxLength(32)
                .IsRequired();

            entity.Property(question => question.AudioUrl)
                .HasColumnName("audio_url")
                .HasMaxLength(Question.AudioUrlMaxLength);

            entity.Property(question => question.OutlineTitle).HasColumnName("outline_title").HasMaxLength(160);
            entity.Property(question => question.SectionName).HasColumnName("section_name").HasMaxLength(160);
            entity.Property(question => question.GradingConfig)
                .HasColumnName("grading_config")
                .HasColumnType("jsonb");

            entity.HasOne(question => question.Topic)
                .WithMany()
                .HasForeignKey(question => question.TopicId)
                .HasConstraintName("fk_questions_topics_topic_id")
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasIndex(question => question.TopicId)
                .HasDatabaseName("ix_questions_topic_id");

            entity.HasMany(question => question.Answers)
                .WithOne(answer => answer.Question)
                .HasForeignKey(answer => answer.QuestionId)
                .OnDelete(DeleteBehavior.Cascade);
        }
    }
}
