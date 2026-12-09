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
        }
    }
}
