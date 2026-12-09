using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Common;
using QuizMate.Domain.Entities;

namespace QuizMate.Infrastructure.Data
{
    public class ApplicationDbContext : IdentityDbContext<AppUser, IdentityRole<int>, int>
    {
        internal const string UniqueSessionAnswerIndex = "IX_QuizSessionAnswers_QuizSessionId_ParticipantId_QuestionId";

        private readonly TimeProvider _timeProvider;

        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options, TimeProvider? timeProvider = null)
            : base(options)
        {
            _timeProvider = timeProvider ?? TimeProvider.System;
        }

        public override Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
        {
            StampAuditFields();
            return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
        }

        public override int SaveChanges(bool acceptAllChangesOnSuccess)
        {
            StampAuditFields();
            return base.SaveChanges(acceptAllChangesOnSuccess);
        }

        private void StampAuditFields()
        {
            var now = _timeProvider.GetUtcNow().UtcDateTime;
            foreach (var entry in ChangeTracker.Entries<IAuditableEntity>())
            {
                if (entry.State == EntityState.Added)
                {
                    entry.Entity.CreatedAt = now;
                }
            }
        }

        protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
        {
            base.OnConfiguring(optionsBuilder);
            
            // Configure PostgreSQL to use UTC for timestamps
            AppContext.SetSwitch("Npgsql.EnableLegacyTimestampBehavior", true);
            AppContext.SetSwitch("Npgsql.DisableDateTimeInfinityConversions", true);
        }

        // EF Core initializes the sets when it constructs the context.
        public DbSet<Quiz> Quizzes { get; set; } = null!;
        public DbSet<Question> Questions { get; set; } = null!;
        public DbSet<Answer> Answers { get; set; } = null!;
        public DbSet<Result> Results { get; set; } = null!;
        public DbSet<ResultAnswer> ResultAnswers { get; set; } = null!;
        public DbSet<Category> Categories { get; set; } = null!;
        public DbSet<SavedQuiz> SavedQuizzes { get; set; } = null!;
        public DbSet<QuizSession> QuizSessions { get; set; } = null!;
        public DbSet<QuizSessionParticipant> QuizSessionParticipants { get; set; } = null!;
        public DbSet<QuizSessionAnswer> QuizSessionAnswers { get; set; } = null!;


        protected override void OnModelCreating(ModelBuilder builder)
        {
            base.OnModelCreating(builder);

            // Entities of the reference layout are configured in Data/Configurations (one IEntityTypeConfiguration each).
            builder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);

            // The database columns are "timestamp with time zone" (InitialCreate). With
            // Npgsql.EnableLegacyTimestampBehavior a DateTime would map to "without time zone", so pin the type.
            foreach (var property in builder.Model.GetEntityTypes().SelectMany(t => t.GetProperties())
                         .Where(p => p.ClrType == typeof(DateTime) || p.ClrType == typeof(DateTime?)))
            {
                property.SetColumnType("timestamp with time zone");
            }

            builder.Entity<Category>()
                .HasMany(c => c.Quizzes)
                .WithOne(q => q.Category)
                .HasForeignKey(q => q.CategoryId);

            builder.Entity<AppUser>()
                .HasMany(u => u.CreatedQuizzes)
                .WithOne(q => q.AppUser)
                .HasForeignKey(q => q.AppUserId)
                .OnDelete(DeleteBehavior.NoAction);

            builder.Entity<Quiz>()
                .HasMany(u => u.Results)
                .WithOne(q => q.Quiz)
                .HasForeignKey(q => q.QuizId);

            builder.Entity<Quiz>()
                .HasMany(u => u.Questions)
                .WithOne(q => q.Quiz)
                .HasForeignKey(q => q.QuizId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.Entity<Question>()
                .HasMany(u => u.Answers)
                .WithOne(q => q.Question)
                .HasForeignKey(q => q.QuestionId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.Entity<AppUser>()
                .HasMany(u => u.QuizResults)
                .WithOne(q => q.AppUser)
                .HasForeignKey(q => q.AppUserId)
                .OnDelete(DeleteBehavior.NoAction);

            builder.Entity<ResultAnswer>()
                .HasOne(r => r.Result)
                .WithMany(r => r.ResultAnswers)
                .HasForeignKey(r => r.ResultId)
                .OnDelete(DeleteBehavior.NoAction);

            builder.Entity<ResultAnswer>()
                .HasOne(r => r.Question)
                .WithMany()
                .HasForeignKey(r => r.QuestionId)
                .OnDelete(DeleteBehavior.NoAction);

            builder.Entity<ResultAnswer>()
                .HasOne(r => r.Answer)
                .WithMany()
                .HasForeignKey(r => r.AnswerId)
                .OnDelete(DeleteBehavior.NoAction);

            builder.Entity<SavedQuiz>()
                .HasOne(sq => sq.AppUser)
                .WithMany(u => u.SavedQuizzes)
                .HasForeignKey(sq => sq.AppUserId)
                .OnDelete(DeleteBehavior.NoAction);

            builder.Entity<SavedQuiz>()
                .HasOne(sq => sq.Quiz)
                .WithMany()
                .HasForeignKey(sq => sq.QuizId)
                .OnDelete(DeleteBehavior.NoAction);

            builder.Entity<Quiz>()
                .Property(q => q.Tags)
                .HasConversion(
                    v => string.Join(',', v),
                    v => v.Split(',', StringSplitOptions.RemoveEmptyEntries).ToList());

            // Quiz Session configurations
            builder.Entity<QuizSession>()
                .HasOne(qs => qs.Quiz)
                .WithMany()
                .HasForeignKey(qs => qs.QuizId)
                .OnDelete(DeleteBehavior.NoAction);

            builder.Entity<QuizSession>()
                .HasOne(qs => qs.Host)
                .WithMany()
                .HasForeignKey(qs => qs.HostId)
                .OnDelete(DeleteBehavior.NoAction);

            builder.Entity<QuizSession>()
                .HasMany(qs => qs.Participants)
                .WithOne(p => p.QuizSession)
                .HasForeignKey(p => p.QuizSessionId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.Entity<QuizSession>()
                .Property(qs => qs.Status)
                .HasConversion<string>();

            // Quiz Session Participant configurations
            builder.Entity<QuizSessionParticipant>()
                .HasOne(p => p.User)
                .WithMany()
                .HasForeignKey(p => p.UserId)
                .OnDelete(DeleteBehavior.NoAction);

            builder.Entity<QuizSessionParticipant>()
                .HasIndex(p => p.ConnectionId)
                .IsUnique();

            // Quiz Session Answer configurations
            builder.Entity<QuizSessionAnswer>()
                .HasIndex(a => new { a.QuizSessionId, a.ParticipantId, a.QuestionId })
                .HasDatabaseName(UniqueSessionAnswerIndex)
                .IsUnique();

            builder.Entity<QuizSessionAnswer>()
                .HasOne(a => a.Participant)
                .WithMany()
                .HasForeignKey(a => a.ParticipantId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.Entity<QuizSessionAnswer>()
                .HasOne(a => a.Question)
                .WithMany()
                .HasForeignKey(a => a.QuestionId)
                .OnDelete(DeleteBehavior.NoAction);

            builder.Entity<QuizSessionAnswer>()
                .HasOne(a => a.Answer)
                .WithMany()
                .HasForeignKey(a => a.AnswerId)
                .OnDelete(DeleteBehavior.NoAction);

            // Ensure unique join codes for active sessions
            builder.Entity<QuizSession>()
                .HasIndex(qs => qs.JoinCode)
                .IsUnique()
                .HasFilter("\"Status\" IN ('Waiting', 'Active')");

            // Seed data must be constant: values computed at model-building time (Guid.NewGuid, DateTime.UtcNow)
            // make every new migration re-seed. These are the values InitialCreate inserted.
            static DateTime SeededAt(long ticks) => new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(ticks);

            // Seed categories data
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
                new { Id = 24, Name = "Literature", Slug = "literature", Description = "Books, authors, literary genres, and famous works.", ColorPreset = "yellow", CreatedAt = SeededAt(4403) }
            };

            builder.Entity<Category>().HasData(categories.Select(category => new
            {
                category.Id,
                category.Name,
                category.Slug,
                category.Description,
                category.ColorPreset,
                category.CreatedAt,
                IsFeatured = false,
                QuizCount = 0,
            }));

            List<IdentityRole<int>> roles = new List<IdentityRole<int>>
            {
                new IdentityRole<int>
                {
                    Id = 1,
                    Name = "Admin",
                    NormalizedName = "ADMIN",
                    ConcurrencyStamp = null
                },
                new IdentityRole<int>
                {
                    Id = 2,
                    Name = "User",
                    NormalizedName = "USER",
                    ConcurrencyStamp = null
                },
            };

            builder.Entity<IdentityRole<int>>().HasData(roles);
        }
    }
}