using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Data.Configurations.Identity
{
    public sealed class AppUserConfiguration : IEntityTypeConfiguration<AppUser>
    {
        internal const string UniqueEmailIndex = "ux_asp_net_users_normalized_email";
        internal const string UniqueUserNameIndex = "ux_asp_net_users_normalized_user_name";

        public void Configure(EntityTypeBuilder<AppUser> entity)
        {
            entity.ToTable(table => table.HasCheckConstraint(
                "ck_asp_net_users_default_persona",
                EnumCheckConstraint.In<PersonaType>("default_persona")));

            entity.Property(user => user.DefaultPersona)
                .HasColumnName("default_persona")
                .HasConversion<string>()
                .HasMaxLength(32)
                .IsRequired();

            entity.Property(user => user.IsManagedChild)
                .HasColumnName("is_managed_child");

            entity.Property(user => user.PreferredLocale)
                .HasColumnName("preferred_locale")
                .HasMaxLength(AppUser.PreferredLocaleMaxLength)
                .IsRequired();

            entity.HasIndex(user => user.NormalizedEmail)
                .IsUnique()
                .HasFilter("\"NormalizedEmail\" IS NOT NULL")
                .HasDatabaseName(UniqueEmailIndex);

            entity.HasIndex(user => user.NormalizedUserName)
                .IsUnique()
                .HasDatabaseName(UniqueUserNameIndex);

            entity.HasMany(user => user.CreatedQuizzes)
                .WithOne(quiz => quiz.Owner)
                .HasForeignKey(quiz => quiz.OwnerId)
                .OnDelete(DeleteBehavior.NoAction);

            entity.HasMany(user => user.QuizResults)
                .WithOne(result => result.User)
                .HasForeignKey(result => result.UserId)
                .OnDelete(DeleteBehavior.NoAction);
        }
    }
}
