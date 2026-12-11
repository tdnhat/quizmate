using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Quizzes
{
    public sealed class SavedQuizConfiguration : IEntityTypeConfiguration<SavedQuiz>
    {
        public void Configure(EntityTypeBuilder<SavedQuiz> entity)
        {
            entity.ToTable("saved_quiz");

            entity.HasOne(sq => sq.User)
                .WithMany(user => user.SavedQuizzes)
                .HasForeignKey(sq => sq.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(sq => sq.Quiz)
                .WithMany()
                .HasForeignKey(sq => sq.QuizId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(sq => new { sq.UserId, sq.QuizId })
                .IsUnique()
                .HasDatabaseName("ux_saved_quizzes_user_id_quiz_id");
        }
    }
}
