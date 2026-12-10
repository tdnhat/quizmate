using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Data.Configurations.Quizzes
{
    public sealed class QuizConfiguration : IEntityTypeConfiguration<Quiz>
    {
        private static readonly JsonSerializerOptions DraftJsonOptions = new()
        {
            Converters = { new JsonStringEnumConverter() },
        };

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
            });

            entity.Property(q => q.Difficulty)
                .HasConversion<string>();

            entity.Property(q => q.Status)
                .HasConversion<string>();

            entity.Property(q => q.PendingDraft)
                .HasConversion(
                    draft => JsonSerializer.Serialize(draft, DraftJsonOptions),
                    json => JsonSerializer.Deserialize<QuizDraft>(json, DraftJsonOptions))
                .HasColumnType("jsonb");

            entity.Property(q => q.Version).HasColumnName("xmin").IsRowVersion();

            entity.HasOne(q => q.DraftCategory)
                .WithMany(category => category.DraftQuizzes)
                .HasForeignKey(q => q.DraftCategoryId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("fk_quizzes_categories_draft_category_id");

            entity.HasIndex(q => q.DraftCategoryId)
                .HasDatabaseName("ix_quizzes_draft_category_id");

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

            entity.HasIndex(q => q.Slug)
                .IsUnique()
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
