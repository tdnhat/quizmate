using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Enums;
using QuizMate.Domain.QuestionBank.Entities;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.QuestionBank
{
    public sealed class QuestionBankItemConfiguration : IEntityTypeConfiguration<QuestionBankItem>
    {
        public void Configure(EntityTypeBuilder<QuestionBankItem> entity)
        {
            entity.ToTable("question_bank_item", table =>
            {
                table.HasCheckConstraint("ck_question_bank_items_points", "\"points\" >= 1");
                table.HasCheckConstraint(
                    "ck_question_bank_items_question_type",
                    EnumCheckConstraint.In<QuestionType>("question_type"));
                table.HasCheckConstraint(
                    "ck_question_bank_items_cognitive_level",
                    EnumCheckConstraint.In<CognitiveLevel>("cognitive_level"));
                table.HasCheckConstraint(
                    "ck_question_bank_items_content_format",
                    EnumCheckConstraint.In<ContentFormat>("content_format"));
                table.HasCheckConstraint(
                    "ck_question_bank_items_time_limit_seconds",
                    $"\"time_limit_seconds\" IS NULL OR (\"time_limit_seconds\" BETWEEN {Question.MinTimeLimitSeconds} AND {Question.MaxTimeLimitSeconds})");
            });

            entity.HasKey(bankItem => bankItem.Id)
                .HasName("pk_question_bank_items");

            entity.Property(bankItem => bankItem.Id).HasColumnName("id");
            entity.Property(bankItem => bankItem.OwnerId).HasColumnName("owner_id");
            entity.Property(bankItem => bankItem.IsPublic).HasColumnName("is_public");
            entity.Property(bankItem => bankItem.SubjectId).HasColumnName("subject_id");
            entity.Property(bankItem => bankItem.TopicId).HasColumnName("topic_id");

            entity.Property(bankItem => bankItem.CognitiveLevel)
                .HasColumnName("cognitive_level")
                .HasConversion<string>()
                .HasMaxLength(32)
                .IsRequired();

            entity.Property(bankItem => bankItem.QuestionType)
                .HasColumnName("question_type")
                .HasConversion<string>()
                .HasMaxLength(32)
                .IsRequired();

            entity.Property(bankItem => bankItem.ContentFormat)
                .HasColumnName("content_format")
                .HasConversion<string>()
                .HasMaxLength(32)
                .IsRequired();

            entity.Property(bankItem => bankItem.Text)
                .HasColumnName("text")
                .IsRequired();

            entity.Property(bankItem => bankItem.Points).HasColumnName("points");
            entity.Property(bankItem => bankItem.TimeLimitSeconds).HasColumnName("time_limit_seconds");

            entity.Property(bankItem => bankItem.ImageUrl)
                .HasColumnName("image_url")
                .HasMaxLength(QuestionBankItem.ImageUrlMaxLength);

            entity.Property(bankItem => bankItem.AudioUrl)
                .HasColumnName("audio_url")
                .HasMaxLength(QuestionBankItem.AudioUrlMaxLength);

            entity.Property(bankItem => bankItem.Explanation).HasColumnName("explanation");

            entity.Property(bankItem => bankItem.GradingConfig)
                .HasColumnName("grading_config")
                .HasColumnType("jsonb");

            entity.Property(bankItem => bankItem.Tags).HasColumnName("tags");
            entity.Property(bankItem => bankItem.Version).HasColumnName("xmin").IsRowVersion();
            entity.Property(bankItem => bankItem.CreatedAt).HasColumnName("created_at");
            entity.Property(bankItem => bankItem.UpdatedAt).HasColumnName("updated_at");

            entity.HasOne(bankItem => bankItem.Owner)
                .WithMany()
                .HasForeignKey(bankItem => bankItem.OwnerId)
                .HasConstraintName("fk_question_bank_items_asp_net_users_owner_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(bankItem => bankItem.Subject)
                .WithMany()
                .HasForeignKey(bankItem => bankItem.SubjectId)
                .HasConstraintName("fk_question_bank_items_subjects_subject_id")
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(bankItem => bankItem.Topic)
                .WithMany()
                .HasForeignKey(bankItem => bankItem.TopicId)
                .HasConstraintName("fk_question_bank_items_topics_topic_id")
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasMany(bankItem => bankItem.Answers)
                .WithOne(answer => answer.QuestionBankItem)
                .HasForeignKey(answer => answer.QuestionBankItemId)
                .HasConstraintName("fk_question_bank_answers_item_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(bankItem => new { bankItem.OwnerId, bankItem.SubjectId, bankItem.TopicId })
                .HasDatabaseName("ix_question_bank_items_owner_subject_topic");

            entity.HasIndex(bankItem => new { bankItem.SubjectId, bankItem.TopicId, bankItem.CognitiveLevel })
                .HasFilter("\"is_public\" = true")
                .HasDatabaseName("ix_question_bank_items_public_subject_topic");

            entity.HasIndex(bankItem => bankItem.Tags)
                .HasMethod("gin")
                .HasDatabaseName("ix_question_bank_items_tags");

            // Image cleanup matches LIKE '%/{publicId}.%', which only a trigram index can serve.
            entity.HasIndex(bankItem => bankItem.ImageUrl)
                .HasMethod("gin")
                .HasOperators("gin_trgm_ops")
                .HasDatabaseName("ix_question_bank_items_image_url_trgm");
        }
    }
}
