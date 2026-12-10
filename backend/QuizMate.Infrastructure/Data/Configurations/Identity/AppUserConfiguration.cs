using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Account.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Identity
{
    public sealed class AppUserConfiguration : IEntityTypeConfiguration<AppUser>
    {
        internal const string UniqueEmailIndex = "ux_asp_net_users_normalized_email";
        internal const string UniqueUserNameIndex = "ux_asp_net_users_normalized_user_name";

        public void Configure(EntityTypeBuilder<AppUser> entity)
        {
            entity.HasIndex(user => user.NormalizedEmail)
                .IsUnique()
                .HasDatabaseName(UniqueEmailIndex);

            entity.HasIndex(user => user.NormalizedUserName)
                .IsUnique()
                .HasDatabaseName(UniqueUserNameIndex);

            entity.HasMany(u => u.CreatedQuizzes)
                .WithOne(q => q.Owner)
                .HasForeignKey(q => q.OwnerId)
                .OnDelete(DeleteBehavior.NoAction);

            entity.HasMany(u => u.QuizResults)
                .WithOne(r => r.User)
                .HasForeignKey(r => r.UserId)
                .OnDelete(DeleteBehavior.NoAction);
        }
    }
}
