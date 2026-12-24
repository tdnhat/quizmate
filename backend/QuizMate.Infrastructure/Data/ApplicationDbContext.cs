using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Curriculum.Entities;
using QuizMate.Domain.QuestionBank.Entities;
using QuizMate.Domain.QuizSessions.Entities;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.AiChat.Entities;
using QuizMate.Domain.Analytics.Entities;
using QuizMate.Domain.Assignments.Entities;
using QuizMate.Domain.Email.Entities;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Infrastructure.Data
{
    public class ApplicationDbContext
        : IdentityDbContext<AppUser, IdentityRole<int>, int>
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
            : base(options)
        {
        }

        public DbSet<StudentProfile> StudentProfiles { get; set; } = null!;
        public DbSet<TeacherProfile> TeacherProfiles { get; set; } = null!;
        public DbSet<ParentStudentLink> ParentStudentLinks { get; set; } = null!;
        public DbSet<EmailActionToken> EmailActionTokens { get; set; } = null!;
        public DbSet<OutboundEmail> OutboundEmails { get; set; } = null!;
        public DbSet<Quiz> Quizzes { get; set; } = null!;
        public DbSet<Question> Questions { get; set; } = null!;
        public DbSet<Answer> Answers { get; set; } = null!;
        public DbSet<Result> Results { get; set; } = null!;
        public DbSet<ResultAnswer> ResultAnswers { get; set; } = null!;
        public DbSet<ResultSubmissionKey> ResultSubmissionKeys { get; set; } = null!;
        public DbSet<Curriculum> Curriculums { get; set; } = null!;
        public DbSet<Grade> Grades { get; set; } = null!;
        public DbSet<Subject> Subjects { get; set; } = null!;
        public DbSet<Topic> Topics { get; set; } = null!;
        public DbSet<QuestionBankItem> QuestionBankItems { get; set; } = null!;
        public DbSet<QuestionBankAnswer> QuestionBankAnswers { get; set; } = null!;
        public DbSet<Classroom> Classrooms { get; set; } = null!;
        public DbSet<ClassroomMember> ClassroomMembers { get; set; } = null!;
        public DbSet<ClassroomGroup> ClassroomGroups { get; set; } = null!;
        public DbSet<ClassroomGroupMember> ClassroomGroupMembers { get; set; } = null!;
        public DbSet<Assignment> Assignments { get; set; } = null!;
        public DbSet<StudentTopicMastery> StudentTopicMasteries { get; set; } = null!;
        public DbSet<MistakeEntry> MistakeEntries { get; set; } = null!;
        public DbSet<ParentWeeklyDigest> ParentWeeklyDigests { get; set; } = null!;
        public DbSet<SavedQuiz> SavedQuizzes { get; set; } = null!;
        public DbSet<QuizSession> QuizSessions { get; set; } = null!;
        public DbSet<QuizSessionParticipant> QuizSessionParticipants { get; set; } = null!;
        public DbSet<QuizSessionAnswer> QuizSessionAnswers { get; set; } = null!;
        public DbSet<AiConversation> AiConversations { get; set; } = null!;
        public DbSet<AiMessage> AiMessages { get; set; } = null!;

        protected override void OnModelCreating(ModelBuilder builder)
        {
            base.OnModelCreating(builder);

            // Trigram indexes let image cleanup find a public id inside stored URLs without scanning whole tables.
            builder.HasPostgresExtension("pg_trgm");

            builder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);

            // Keep UTC timestamps aligned with InitialCreate and the default Npgsql mapping.
            foreach (var property in builder.Model.GetEntityTypes().SelectMany(entityType => entityType.GetProperties())
                         .Where(property => property.ClrType == typeof(DateTime) || property.ClrType == typeof(DateTime?)))
            {
                property.SetColumnType("timestamp with time zone");
            }
        }
    }
}
