using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Quizzes
{
    public sealed class SavedQuizConfiguration : IEntityTypeConfiguration<SavedQuiz>
    {
        public void Configure(EntityTypeBuilder<SavedQuiz> entity)
        {
            entity.HasOne(sq => sq.AppUser)
                .WithMany(u => u.SavedQuizzes)
                .HasForeignKey(sq => sq.AppUserId)
                .OnDelete(DeleteBehavior.NoAction);

            entity.HasOne(sq => sq.Quiz)
                .WithMany()
                .HasForeignKey(sq => sq.QuizId)
                .OnDelete(DeleteBehavior.NoAction);

            // A user saves a quiz once. ux_ indexes enforce a business rule; the unit of work reports a violation
            // as 409 Conflict, which is what the losing request of two concurrent toggles gets.
            entity.HasIndex(sq => new { sq.AppUserId, sq.QuizId })
                .IsUnique()
                .HasDatabaseName("ux_saved_quizzes_app_user_id_quiz_id");
        }
    }
}
