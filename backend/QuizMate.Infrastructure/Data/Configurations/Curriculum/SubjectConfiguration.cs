using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Curriculum.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Curriculum
{
    public sealed class SubjectConfiguration : IEntityTypeConfiguration<Subject>
    {
        public void Configure(EntityTypeBuilder<Subject> entity)
        {
            entity.ToTable("subjects");

            entity.HasKey(subject => subject.Id)
                .HasName("pk_subjects");

            entity.Property(subject => subject.Id)
                .HasColumnName("id");

            entity.Property(subject => subject.GradeId)
                .HasColumnName("grade_id");

            entity.Property(subject => subject.Name)
                .HasColumnName("name")
                .HasMaxLength(Subject.NameMaxLength)
                .IsRequired();

            entity.Property(subject => subject.Slug)
                .HasColumnName("slug")
                .HasMaxLength(Subject.SlugMaxLength)
                .IsRequired();

            entity.Property(subject => subject.Description)
                .HasColumnName("description")
                .HasMaxLength(Subject.DescriptionMaxLength);

            entity.Property(subject => subject.Icon)
                .HasColumnName("icon")
                .HasMaxLength(Subject.IconMaxLength);

            entity.Property(subject => subject.ColorPreset)
                .HasColumnName("color_preset")
                .HasMaxLength(Subject.ColorPresetMaxLength)
                .IsRequired();

            entity.Property(subject => subject.DisplayOrder)
                .HasColumnName("display_order");

            entity.Property(subject => subject.IsFeatured)
                .HasColumnName("is_featured");

            entity.Property(subject => subject.IsActive)
                .HasColumnName("is_active");

            entity.Property(subject => subject.CreatedAt)
                .HasColumnName("created_at");

            entity.Property(subject => subject.UpdatedAt)
                .HasColumnName("updated_at");

            entity.HasOne(subject => subject.Grade)
                .WithMany(grade => grade.Subjects)
                .HasForeignKey(subject => subject.GradeId)
                .HasConstraintName("fk_subjects_grades_grade_id")
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasIndex(subject => new { subject.GradeId, subject.Slug })
                .IsUnique()
                .HasDatabaseName("ux_subjects_grade_id_slug");

            entity.HasIndex(subject => new { subject.GradeId, subject.DisplayOrder })
                .HasDatabaseName("ix_subjects_grade_id_display_order");
        }
    }
}
