using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Classrooms.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Classrooms
{
    public sealed class ClassroomGroupMemberConfiguration : IEntityTypeConfiguration<ClassroomGroupMember>
    {
        public void Configure(EntityTypeBuilder<ClassroomGroupMember> entity)
        {
            entity.ToTable("classroom_group_members");

            entity.HasKey(member => member.Id)
                .HasName("pk_classroom_group_members");

            entity.Property(member => member.Id).HasColumnName("id");
            entity.Property(member => member.ClassroomGroupId).HasColumnName("classroom_group_id");
            entity.Property(member => member.StudentId).HasColumnName("student_id");

            entity.HasOne(member => member.Student)
                .WithMany()
                .HasForeignKey(member => member.StudentId)
                .HasConstraintName("fk_classroom_group_members_asp_net_users_student_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(member => new { member.ClassroomGroupId, member.StudentId })
                .IsUnique()
                .HasDatabaseName("ux_classroom_group_members_group_student");
        }
    }
}
