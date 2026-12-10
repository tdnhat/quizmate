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
                },
                new IdentityRole<int>
                {
                    Id = 3,
                    Name = RoleNames.Student,
                    NormalizedName = RoleNames.Student.ToUpperInvariant(),
                    ConcurrencyStamp = null,
                },
                new IdentityRole<int>
                {
                    Id = 4,
                    Name = RoleNames.Teacher,
                    NormalizedName = RoleNames.Teacher.ToUpperInvariant(),
                    ConcurrencyStamp = null,
                },
                new IdentityRole<int>
                {
                    Id = 5,
                    Name = RoleNames.Parent,
                    NormalizedName = RoleNames.Parent.ToUpperInvariant(),
                    ConcurrencyStamp = null,
                });
        }
    }
}
