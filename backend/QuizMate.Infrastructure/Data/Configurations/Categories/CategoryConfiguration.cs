using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Categories.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Categories
{
    public sealed class CategoryConfiguration : IEntityTypeConfiguration<Category>
    {
        public void Configure(EntityTypeBuilder<Category> entity)
        {
            entity.Property(c => c.Name)
                .HasMaxLength(Category.NameMaxLength);

            entity.Property(c => c.Description)
                .HasMaxLength(Category.DescriptionMaxLength);

            entity.Property(c => c.Icon)
                .HasMaxLength(Category.IconMaxLength);

            entity.HasOne(c => c.ParentCategory)
                .WithMany(c => c.SubCategories)
                .HasForeignKey(c => c.ParentCategoryId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasMany(c => c.Quizzes)
                .WithOne(q => q.Category)
                .HasForeignKey(q => q.CategoryId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasIndex(c => c.Slug)
                .IsUnique()
                .HasDatabaseName("ux_categories_slug");

            entity.HasIndex(c => new { c.ParentCategoryId, c.DisplayOrder })
                .HasDatabaseName("ix_categories_parent_display_order");

            // Use the fixed values from InitialCreate so EF does not generate seed updates.
            static DateTime SeededAt(long ticks) =>
                new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(ticks);

            var categories = new[]
            {
                // Academic categories
                new { Id = 1, Name = "Programming", Slug = "programming", Description = "Quizzes about programming languages, concepts, and software development.", ColorPreset = "blue", CreatedAt = SeededAt(4129) },
                new { Id = 2, Name = "Computer Science", Slug = "computer-science", Description = "Theoretical computer science, algorithms, data structures, and computing concepts.", ColorPreset = "indigo", CreatedAt = SeededAt(4136) },
                new { Id = 3, Name = "Mathematics", Slug = "mathematics", Description = "Quizzes covering various mathematical concepts, from algebra to calculus.", ColorPreset = "teal", CreatedAt = SeededAt(4145) },
                new { Id = 4, Name = "Science", Slug = "science", Description = "General science topics including physics, chemistry, and biology.", ColorPreset = "green", CreatedAt = SeededAt(4153) },
                new { Id = 5, Name = "History", Slug = "history", Description = "Historical events, figures, and time periods from around the world.", ColorPreset = "orange", CreatedAt = SeededAt(4162) },

                // Technology categories
                new { Id = 6, Name = "Web Development", Slug = "web-dev", Description = "Frontend, backend, and full-stack web development topics.", ColorPreset = "sky", CreatedAt = SeededAt(4185) },
                new { Id = 7, Name = "Data Science", Slug = "data-science", Description = "Data analysis, machine learning, and statistical methods.", ColorPreset = "purple", CreatedAt = SeededAt(4195) },
                new { Id = 8, Name = "Artificial Intelligence", Slug = "ai", Description = "AI concepts, machine learning, neural networks, and their applications.", ColorPreset = "violet", CreatedAt = SeededAt(4264) },
                new { Id = 9, Name = "Mobile Development", Slug = "mobile-dev", Description = "iOS, Android, and cross-platform mobile development.", ColorPreset = "emerald", CreatedAt = SeededAt(4273) },
                new { Id = 10, Name = "Cybersecurity", Slug = "cybersecurity", Description = "Computer security, network security, and ethical hacking.", ColorPreset = "red", CreatedAt = SeededAt(4283) },

                // Business & Professional
                new { Id = 11, Name = "Business & Management", Slug = "business", Description = "Business concepts, management theories, and organizational behavior.", ColorPreset = "slate", CreatedAt = SeededAt(4291) },
                new { Id = 12, Name = "Finance", Slug = "finance", Description = "Personal finance, investing, accounting, and financial markets.", ColorPreset = "green", CreatedAt = SeededAt(4300) },
                new { Id = 13, Name = "Marketing", Slug = "marketing", Description = "Marketing strategies, consumer behavior, and advertising techniques.", ColorPreset = "pink", CreatedAt = SeededAt(4308) },
                new { Id = 14, Name = "Entrepreneurship", Slug = "entrepreneurship", Description = "Startup concepts, business models, and entrepreneurial mindset.", ColorPreset = "yellow", CreatedAt = SeededAt(4320) },

                // Entertainment & Pop Culture
                new { Id = 15, Name = "Movies & TV", Slug = "movies", Description = "Film history, TV shows, actors, directors, and cinema trivia.", ColorPreset = "red", CreatedAt = SeededAt(4329) },
                new { Id = 16, Name = "Music", Slug = "music", Description = "Musical genres, artists, bands, instruments, and music theory.", ColorPreset = "purple", CreatedAt = SeededAt(4336) },
                new { Id = 17, Name = "Gaming", Slug = "gaming", Description = "Video games, gaming platforms, game development, and gaming culture.", ColorPreset = "lime", CreatedAt = SeededAt(4345) },
                new { Id = 18, Name = "Sports", Slug = "sports", Description = "Various sports, athletes, championships, and sporting events.", ColorPreset = "blue", CreatedAt = SeededAt(4355) },

                // Miscellaneous
                new { Id = 19, Name = "General Knowledge", Slug = "general-knowledge", Description = "Diverse topics testing overall knowledge and trivia.", ColorPreset = "teal", CreatedAt = SeededAt(4363) },
                new { Id = 20, Name = "Languages", Slug = "language", Description = "Vocabulary, grammar, and linguistic concepts from various languages.", ColorPreset = "indigo", CreatedAt = SeededAt(4372) },
                new { Id = 21, Name = "Geography", Slug = "geography", Description = "Countries, capitals, natural features, and global geography.", ColorPreset = "emerald", CreatedAt = SeededAt(4380) },
                new { Id = 22, Name = "Food & Cooking", Slug = "food-cooking", Description = "Culinary arts, cuisine, ingredients, and cooking techniques.", ColorPreset = "orange", CreatedAt = SeededAt(4390) },
                new { Id = 23, Name = "Art & Design", Slug = "art-design", Description = "Fine arts, design principles, art history, and creative techniques.", ColorPreset = "violet", CreatedAt = SeededAt(4395) },
                new { Id = 24, Name = "Literature", Slug = "literature", Description = "Books, authors, literary genres, and famous works.", ColorPreset = "yellow", CreatedAt = SeededAt(4403) },
            };

            entity.HasData(categories.Select(category => new
            {
                category.Id,
                category.Name,
                category.Slug,
                category.Description,
                category.ColorPreset,
                category.CreatedAt,
                IsFeatured = false,
                IsActive = true,
                DisplayOrder = 0,
            }));
        }
    }
}
