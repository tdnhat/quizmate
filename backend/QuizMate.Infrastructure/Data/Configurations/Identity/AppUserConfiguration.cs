using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Account.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Identity
{
    public sealed class AppUserConfiguration : IEntityTypeConfiguration<AppUser>
    {
        public void Configure(EntityTypeBuilder<AppUser> entity)
        {
            entity.HasMany(u => u.CreatedQuizzes)
                .WithOne(q => q.AppUser)
                .HasForeignKey(q => q.AppUserId)
                .OnDelete(DeleteBehavior.NoAction);

            entity.HasMany(u => u.QuizResults)
                .WithOne(r => r.AppUser)
                .HasForeignKey(r => r.AppUserId)
                .OnDelete(DeleteBehavior.NoAction);
        }
    }
}
