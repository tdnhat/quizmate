using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Data.Configurations.Account
{
    public sealed class StudentProfileConfiguration : IEntityTypeConfiguration<StudentProfile>
    {
        public void Configure(EntityTypeBuilder<StudentProfile> entity)
        {
            entity.ToTable("student_profile", table => table.HasCheckConstraint(
                "ck_student_profiles_education_stage",
                "\"education_stage\" IS NULL OR " + EnumCheckConstraint.In<EducationStage>("education_stage")));

            entity.HasKey(profile => profile.Id)
                .HasName("pk_student_profiles");

            entity.Property(profile => profile.Id)
                .HasColumnName("id");

            entity.Property(profile => profile.UserId)
                .HasColumnName("user_id");

            entity.Property(profile => profile.EducationStage)
                .HasColumnName("education_stage")
                .HasConversion<string>()
                .HasMaxLength(32);

            entity.Property(profile => profile.CurriculumId)
                .HasColumnName("curriculum_id");

            entity.Property(profile => profile.GradeId)
                .HasColumnName("grade_id");

            entity.Property(profile => profile.FavoriteSubjectIds)
                .HasColumnName("favorite_subject_ids");

            entity.Property(profile => profile.OnboardingDismissed)
                .HasColumnName("onboarding_dismissed")
                .HasDefaultValue(false);

            entity.Property(profile => profile.LearningGoal)
                .HasColumnName("learning_goal")
                .HasMaxLength(StudentProfile.LearningGoalMaxLength);

            entity.Property(profile => profile.CreatedAt)
                .HasColumnName("created_at");

            entity.Property(profile => profile.UpdatedAt)
                .HasColumnName("updated_at");

            entity.HasOne(profile => profile.User)
                .WithOne(user => user.StudentProfile)
                .HasForeignKey<StudentProfile>(profile => profile.UserId)
                .HasConstraintName("fk_student_profiles_asp_net_users_user_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(profile => profile.Curriculum)
                .WithMany()
                .HasForeignKey(profile => profile.CurriculumId)
                .HasConstraintName("fk_student_profiles_curriculums_curriculum_id")
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(profile => profile.Grade)
                .WithMany()
                .HasForeignKey(profile => profile.GradeId)
                .HasConstraintName("fk_student_profiles_grades_grade_id")
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasIndex(profile => profile.UserId)
                .IsUnique()
                .HasDatabaseName("ux_student_profiles_user_id");
        }
    }
}
