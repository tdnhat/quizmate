using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Curriculum.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Data.Configurations.Curriculum
{
    public sealed class GradeConfiguration : IEntityTypeConfiguration<Grade>
    {
        public void Configure(EntityTypeBuilder<Grade> entity)
        {
            entity.ToTable("grades", table => table.HasCheckConstraint(
                "ck_grades_education_stage",
                EnumCheckConstraint.In<EducationStage>("education_stage")));

            entity.HasKey(grade => grade.Id)
                .HasName("pk_grades");

            entity.Property(grade => grade.Id)
                .HasColumnName("id");

            entity.Property(grade => grade.CurriculumId)
                .HasColumnName("curriculum_id");

            entity.Property(grade => grade.EducationStage)
                .HasColumnName("education_stage")
                .HasConversion<string>()
                .HasMaxLength(32)
                .IsRequired();

            entity.Property(grade => grade.Code)
                .HasColumnName("code")
                .HasMaxLength(Grade.CodeMaxLength)
                .IsRequired();

            entity.Property(grade => grade.Name)
                .HasColumnName("name")
                .HasMaxLength(Grade.NameMaxLength)
                .IsRequired();

            entity.Property(grade => grade.Slug)
                .HasColumnName("slug")
                .HasMaxLength(Grade.SlugMaxLength)
                .IsRequired();

            entity.Property(grade => grade.DisplayOrder)
                .HasColumnName("display_order");

            entity.Property(grade => grade.IsActive)
                .HasColumnName("is_active");

            entity.Property(grade => grade.CreatedAt)
                .HasColumnName("created_at");

            entity.Property(grade => grade.UpdatedAt)
                .HasColumnName("updated_at");

            entity.HasOne(grade => grade.Curriculum)
                .WithMany(curriculum => curriculum.Grades)
                .HasForeignKey(grade => grade.CurriculumId)
                .HasConstraintName("fk_grades_curriculums_curriculum_id")
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasIndex(grade => new { grade.CurriculumId, grade.Code })
                .IsUnique()
                .HasDatabaseName("ux_grades_curriculum_id_code");

            entity.HasIndex(grade => new { grade.CurriculumId, grade.Slug })
                .IsUnique()
                .HasDatabaseName("ux_grades_curriculum_id_slug");

            entity.HasIndex(grade => new { grade.CurriculumId, grade.DisplayOrder })
                .HasDatabaseName("ix_grades_curriculum_id_display_order");

            entity.HasIndex(grade => grade.EducationStage)
                .HasDatabaseName("ix_grades_education_stage");
        }
    }
}
