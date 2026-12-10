using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Account.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Identity
{
    public sealed class TeacherProfileConfiguration : IEntityTypeConfiguration<TeacherProfile>
    {
        public void Configure(EntityTypeBuilder<TeacherProfile> entity)
        {
            entity.ToTable("teacher_profiles");

            entity.HasKey(profile => profile.Id)
                .HasName("pk_teacher_profiles");

            entity.Property(profile => profile.Id)
                .HasColumnName("id");

            entity.Property(profile => profile.UserId)
                .HasColumnName("user_id");

            entity.Property(profile => profile.Bio)
                .HasColumnName("bio")
                .HasMaxLength(TeacherProfile.BioMaxLength);

            entity.Property(profile => profile.Specialization)
                .HasColumnName("specialization")
                .HasMaxLength(TeacherProfile.SpecializationMaxLength);

            entity.Property(profile => profile.OrganizationName)
                .HasColumnName("organization_name")
                .HasMaxLength(TeacherProfile.OrganizationNameMaxLength);

            entity.Property(profile => profile.CreatedAt)
                .HasColumnName("created_at");

            entity.Property(profile => profile.UpdatedAt)
                .HasColumnName("updated_at");

            entity.HasOne(profile => profile.User)
                .WithOne(user => user.TeacherProfile)
                .HasForeignKey<TeacherProfile>(profile => profile.UserId)
                .HasConstraintName("fk_teacher_profiles_asp_net_users_user_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(profile => profile.UserId)
                .IsUnique()
                .HasDatabaseName("ux_teacher_profiles_user_id");
        }
    }
}
