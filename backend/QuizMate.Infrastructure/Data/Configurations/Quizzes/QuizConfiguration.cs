using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Quizzes
{
    public sealed class QuizConfiguration : IEntityTypeConfiguration<Quiz>
    {
        public void Configure(EntityTypeBuilder<Quiz> entity)
        {
            // The same limits Quiz.Update checks, so a write that skips the entity still cannot store bad values.
            entity.ToTable("Quizzes", table =>
            {
                table.HasCheckConstraint(
                    "ck_quizzes_passing_score",
                    $"\"PassingScore\" BETWEEN {Quiz.MinPassingScore} AND {Quiz.MaxPassingScore}");
                table.HasCheckConstraint(
                    "ck_quizzes_difficulty",
                    $"\"Difficulty\" IN ({string.Join(", ", Quiz.Difficulties.Select(d => $"'{d}'"))})");
            });

            entity.Property(q => q.Title)
                .HasMaxLength(Quiz.TitleMaxLength);

            // Deleting a quiz cascades in the database to its questions, answers, results, saves, reviews and
            // live sessions; a new table that references a quiz should cascade too (finding Q2).
            entity.HasMany(q => q.Results)
                .WithOne(r => r.Quiz)
                .HasForeignKey(r => r.QuizId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasMany(q => q.Questions)
                .WithOne(question => question.Quiz)
                .HasForeignKey(question => question.QuizId)
                .OnDelete(DeleteBehavior.Cascade);

            // GET /api/quizzes/slug/{slug} needs one quiz per slug. QuizCommandService picks a free slug first;
            // this ux_ index catches the race and is reported as 409 Conflict.
            entity.HasIndex(q => q.Slug)
                .IsUnique()
                .HasDatabaseName("ux_quizzes_slug");

            var tagsComparer = new ValueComparer<List<string>>(
                (left, right) => ReferenceEquals(left, right) || (left != null && right != null && left.SequenceEqual(right)),
                list => list.Aggregate(0, (hash, item) => HashCode.Combine(hash, StringComparer.Ordinal.GetHashCode(item))),
                list => list.ToList());

            entity.Property(q => q.Tags)
                .HasConversion(
                    v => string.Join(',', v),
                    v => v.Split(',', StringSplitOptions.RemoveEmptyEntries).ToList(),
                    tagsComparer);
        }
    }
}
