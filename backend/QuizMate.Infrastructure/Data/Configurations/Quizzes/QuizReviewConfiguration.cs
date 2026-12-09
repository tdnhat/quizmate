using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Quizzes
{
    public sealed class QuizReviewConfiguration : IEntityTypeConfiguration<QuizReview>
    {
        public void Configure(EntityTypeBuilder<QuizReview> entity)
        {
            entity.ToTable("quiz_reviews", table => table.HasCheckConstraint(
                "ck_quiz_reviews_rating",
                $"rating BETWEEN {QuizReview.MinRating} AND {QuizReview.MaxRating}"));

            entity.HasKey(review => review.Id)
                .HasName("pk_quiz_reviews");

            entity.Property(review => review.Id)
                .HasColumnName("id")
                .UseIdentityByDefaultColumn();

            entity.Property(review => review.QuizId)
                .HasColumnName("quiz_id");

            entity.Property(review => review.AuthorId)
                .HasColumnName("author_id");

            entity.Property(review => review.Rating)
                .HasColumnName("rating");

            entity.Property(review => review.Comment)
                .HasColumnName("comment")
                .HasMaxLength(QuizReview.CommentMaxLength);

            entity.Property(review => review.CreatedAt)
                .HasColumnName("created_at");

            entity.Property(review => review.UpdatedAt)
                .HasColumnName("updated_at");

            entity.HasOne<Quiz>()
                .WithMany()
                .HasForeignKey(review => review.QuizId)
                .HasConstraintName("fk_quiz_reviews_quizzes_quiz_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(review => review.Author)
                .WithMany()
                .HasForeignKey(review => review.AuthorId)
                .HasConstraintName("fk_quiz_reviews_users_author_id")
                .OnDelete(DeleteBehavior.Restrict);

            // ux_ indexes enforce a business rule; the unit of work reports a violation as 409 Conflict.
            entity.HasIndex(review => new { review.QuizId, review.AuthorId })
                .IsUnique()
                .HasDatabaseName("ux_quiz_reviews_quiz_id_author_id");

            entity.HasIndex(review => new { review.QuizId, review.CreatedAt })
                .HasDatabaseName("ix_quiz_reviews_quiz_id_created_at");

            entity.HasIndex(review => review.AuthorId)
                .HasDatabaseName("ix_quiz_reviews_author_id");
        }
    }
}
