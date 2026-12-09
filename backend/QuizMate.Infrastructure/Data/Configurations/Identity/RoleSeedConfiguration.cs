using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Constants;

namespace QuizMate.Infrastructure.Data.Configurations.Identity
{
    public sealed class RoleSeedConfiguration : IEntityTypeConfiguration<IdentityRole<int>>
    {
        public void Configure(EntityTypeBuilder<IdentityRole<int>> entity)
        {
            entity.HasData(
                new IdentityRole<int>
                {
                    Id = 1,
                    Name = RoleNames.Admin,
                    NormalizedName = RoleNames.Admin.ToUpperInvariant(),
                    ConcurrencyStamp = null,
                },
                new IdentityRole<int>
                {
                    Id = 2,
                    Name = RoleNames.User,
                    NormalizedName = RoleNames.User.ToUpperInvariant(),
                    ConcurrencyStamp = null,
                });
        }
    }
}
