using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Data.Configurations.Classrooms
{
    public sealed class ClassroomConfiguration : IEntityTypeConfiguration<Classroom>
    {
        public void Configure(EntityTypeBuilder<Classroom> entity)
        {
            entity.ToTable("classrooms", table => table.HasCheckConstraint(
                "ck_classrooms_education_stage",
                EnumCheckConstraint.In<EducationStage>("education_stage")));

            entity.HasKey(classroom => classroom.Id)
                .HasName("pk_classrooms");

            entity.Property(classroom => classroom.Id).HasColumnName("id");
            entity.Property(classroom => classroom.TeacherId).HasColumnName("teacher_id");

            entity.Property(classroom => classroom.Name)
                .HasColumnName("name")
                .HasMaxLength(Classroom.NameMaxLength)
                .IsRequired();

            entity.Property(classroom => classroom.Description)
                .HasColumnName("description")
                .HasMaxLength(Classroom.DescriptionMaxLength);

            entity.Property(classroom => classroom.EducationStage)
                .HasColumnName("education_stage")
                .HasConversion<string>()
                .HasMaxLength(32)
                .IsRequired();

            entity.Property(classroom => classroom.CurriculumId).HasColumnName("curriculum_id");
            entity.Property(classroom => classroom.GradeId).HasColumnName("grade_id");
            entity.Property(classroom => classroom.SubjectId).HasColumnName("subject_id");

            entity.Property(classroom => classroom.JoinCode)
                .HasColumnName("join_code")
                .HasMaxLength(Classroom.JoinCodeMaxLength)
                .IsRequired();

            entity.Property(classroom => classroom.RequireApproval).HasColumnName("require_approval");
            entity.Property(classroom => classroom.IsArchived).HasColumnName("is_archived");
            entity.Property(classroom => classroom.CreatedAt).HasColumnName("created_at");
            entity.Property(classroom => classroom.UpdatedAt).HasColumnName("updated_at");

            entity.HasOne(classroom => classroom.Teacher)
                .WithMany()
                .HasForeignKey(classroom => classroom.TeacherId)
                .HasConstraintName("fk_classrooms_asp_net_users_teacher_id")
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(classroom => classroom.Curriculum)
                .WithMany()
                .HasForeignKey(classroom => classroom.CurriculumId)
                .HasConstraintName("fk_classrooms_curriculums_curriculum_id")
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(classroom => classroom.Grade)
                .WithMany()
                .HasForeignKey(classroom => classroom.GradeId)
                .HasConstraintName("fk_classrooms_grades_grade_id")
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(classroom => classroom.Subject)
                .WithMany()
                .HasForeignKey(classroom => classroom.SubjectId)
                .HasConstraintName("fk_classrooms_subjects_subject_id")
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasMany(classroom => classroom.Members)
                .WithOne(member => member.Classroom)
                .HasForeignKey(member => member.ClassroomId)
                .HasConstraintName("fk_classroom_members_classrooms_classroom_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasMany(classroom => classroom.Groups)
                .WithOne(group => group.Classroom)
                .HasForeignKey(group => group.ClassroomId)
                .HasConstraintName("fk_classroom_groups_classrooms_classroom_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(classroom => classroom.JoinCode)
                .IsUnique()
                .HasDatabaseName("ux_classrooms_join_code");

            entity.HasIndex(classroom => new { classroom.TeacherId, classroom.IsArchived })
                .HasDatabaseName("ix_classrooms_teacher_archived");
        }
    }
}
