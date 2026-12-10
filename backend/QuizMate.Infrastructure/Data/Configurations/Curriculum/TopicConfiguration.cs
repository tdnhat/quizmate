using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Curriculum.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Curriculum
{
    public sealed class TopicConfiguration : IEntityTypeConfiguration<Topic>
    {
        public void Configure(EntityTypeBuilder<Topic> entity)
        {
            entity.ToTable("topics", table => table.HasCheckConstraint(
                "ck_topics_ownership",
                "(\"is_official\" = true AND \"owner_id\" IS NULL) OR (\"is_official\" = false AND \"owner_id\" IS NOT NULL)"));

            entity.HasKey(topic => topic.Id)
                .HasName("pk_topics");

            entity.Property(topic => topic.Id)
                .HasColumnName("id");

            entity.Property(topic => topic.SubjectId)
                .HasColumnName("subject_id");

            entity.Property(topic => topic.ParentTopicId)
                .HasColumnName("parent_topic_id");

            entity.Property(topic => topic.Name)
                .HasColumnName("name")
                .HasMaxLength(Topic.NameMaxLength)
                .IsRequired();

            entity.Property(topic => topic.Slug)
                .HasColumnName("slug")
                .HasMaxLength(Topic.SlugMaxLength)
                .IsRequired();

            entity.Property(topic => topic.Description)
                .HasColumnName("description")
                .HasMaxLength(Topic.DescriptionMaxLength);

            entity.Property(topic => topic.IsOfficial)
                .HasColumnName("is_official");

            entity.Property(topic => topic.OwnerId)
                .HasColumnName("owner_id");

            entity.Property(topic => topic.DisplayOrder)
                .HasColumnName("display_order");

            entity.Property(topic => topic.IsActive)
                .HasColumnName("is_active");

            entity.Property(topic => topic.CreatedAt)
                .HasColumnName("created_at");

            entity.Property(topic => topic.UpdatedAt)
                .HasColumnName("updated_at");

            entity.HasOne(topic => topic.Subject)
                .WithMany(subject => subject.Topics)
                .HasForeignKey(topic => topic.SubjectId)
                .HasConstraintName("fk_topics_subjects_subject_id")
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(topic => topic.ParentTopic)
                .WithMany(topic => topic.SubTopics)
                .HasForeignKey(topic => topic.ParentTopicId)
                .HasConstraintName("fk_topics_topics_parent_topic_id")
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(topic => topic.Owner)
                .WithMany()
                .HasForeignKey(topic => topic.OwnerId)
                .HasConstraintName("fk_topics_asp_net_users_owner_id")
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasIndex(topic => new { topic.SubjectId, topic.Slug })
                .IsUnique()
                .HasFilter("\"is_official\" = true")
                .HasDatabaseName("ux_topics_official_subject_slug");

            entity.HasIndex(topic => new { topic.OwnerId, topic.SubjectId, topic.Slug })
                .IsUnique()
                .HasFilter("\"is_official\" = false")
                .HasDatabaseName("ux_topics_custom_owner_subject_slug");

            entity.HasIndex(topic => new { topic.SubjectId, topic.ParentTopicId, topic.DisplayOrder })
                .HasDatabaseName("ix_topics_subject_parent_order");
        }
    }
}
