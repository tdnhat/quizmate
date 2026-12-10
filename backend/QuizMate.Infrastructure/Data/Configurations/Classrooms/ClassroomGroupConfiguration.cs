using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Classrooms.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Classrooms
{
    public sealed class ClassroomGroupConfiguration : IEntityTypeConfiguration<ClassroomGroup>
    {
        public void Configure(EntityTypeBuilder<ClassroomGroup> entity)
        {
            entity.ToTable("classroom_groups");

            entity.HasKey(group => group.Id)
                .HasName("pk_classroom_groups");

            entity.Property(group => group.Id).HasColumnName("id");
            entity.Property(group => group.ClassroomId).HasColumnName("classroom_id");

            entity.Property(group => group.Name)
                .HasColumnName("name")
                .HasMaxLength(ClassroomGroup.NameMaxLength)
                .IsRequired();

            entity.Property(group => group.Description)
                .HasColumnName("description")
                .HasMaxLength(ClassroomGroup.DescriptionMaxLength);

            entity.Property(group => group.CreatedAt).HasColumnName("created_at");
            entity.Property(group => group.UpdatedAt).HasColumnName("updated_at");

            entity.HasMany(group => group.GroupMembers)
                .WithOne(member => member.ClassroomGroup)
                .HasForeignKey(member => member.ClassroomGroupId)
                .HasConstraintName("fk_classroom_group_members_groups_group_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(group => new { group.ClassroomId, group.Name })
                .IsUnique()
                .HasDatabaseName("ux_classroom_groups_classroom_name");
        }
    }
}
