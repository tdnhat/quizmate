using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Curriculum.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Curriculum
{
    public sealed class CurriculumConfiguration : IEntityTypeConfiguration<Domain.Curriculum.Entities.Curriculum>
    {
        public void Configure(EntityTypeBuilder<Domain.Curriculum.Entities.Curriculum> entity)
        {
            entity.ToTable("curriculums");

            entity.HasKey(curriculum => curriculum.Id)
                .HasName("pk_curriculums");

            entity.Property(curriculum => curriculum.Id)
                .HasColumnName("id");

            entity.Property(curriculum => curriculum.Code)
                .HasColumnName("code")
                .HasMaxLength(Domain.Curriculum.Entities.Curriculum.CodeMaxLength)
                .IsRequired();

            entity.Property(curriculum => curriculum.Name)
                .HasColumnName("name")
                .HasMaxLength(Domain.Curriculum.Entities.Curriculum.NameMaxLength)
                .IsRequired();

            entity.Property(curriculum => curriculum.CountryCode)
                .HasColumnName("country_code")
                .HasMaxLength(Domain.Curriculum.Entities.Curriculum.CountryCodeMaxLength);

            entity.Property(curriculum => curriculum.Description)
                .HasColumnName("description")
                .HasMaxLength(Domain.Curriculum.Entities.Curriculum.DescriptionMaxLength);

            entity.Property(curriculum => curriculum.DisplayOrder)
                .HasColumnName("display_order");

            entity.Property(curriculum => curriculum.IsActive)
                .HasColumnName("is_active");

            entity.Property(curriculum => curriculum.CreatedAt)
                .HasColumnName("created_at");

            entity.Property(curriculum => curriculum.UpdatedAt)
                .HasColumnName("updated_at");

            entity.HasIndex(curriculum => curriculum.Code)
                .IsUnique()
                .HasDatabaseName("ux_curriculums_code");

            entity.HasIndex(curriculum => curriculum.DisplayOrder)
                .HasDatabaseName("ix_curriculums_display_order");

            var seededAt = new DateTime(2026, 12, 10, 0, 0, 0, DateTimeKind.Utc);
            entity.HasData(
                new
                {
                    Id = 1,
                    Code = "VN-MOET",
                    Name = "Vietnam MOET Curriculum",
                    CountryCode = "VN",
                    Description = "Standard Vietnamese K-12 curriculum by the Ministry of Education and Training.",
                    DisplayOrder = 1,
                    IsActive = true,
                    CreatedAt = seededAt,
                    UpdatedAt = seededAt,
                },
                new
                {
                    Id = 2,
                    Code = "US-K12",
                    Name = "US K-12 Common Core",
                    CountryCode = "US",
                    Description = "United States K-12 academic standards.",
                    DisplayOrder = 2,
                    IsActive = true,
                    CreatedAt = seededAt,
                    UpdatedAt = seededAt,
                },
                new
                {
                    Id = 3,
                    Code = "GENERAL",
                    Name = "International & Higher Education",
                    CountryCode = (string?)null,
                    Description = "University, professional, and cross-border study tracks.",
                    DisplayOrder = 3,
                    IsActive = true,
                    CreatedAt = seededAt,
                    UpdatedAt = seededAt,
                });
        }
    }
}
