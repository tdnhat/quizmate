using QuizMate.Domain.Common;

namespace QuizMate.Domain.Account.Entities
{
    public partial class TeacherProfile : FullAuditEntity, IAggregateRoot
    {
        public const int BioMaxLength = 1000;
        public const int SpecializationMaxLength = 200;
        public const int OrganizationNameMaxLength = 200;

        protected TeacherProfile()
        {
        }

        public int UserId { get; private set; }
        public string? Bio { get; private set; }
        public string? Specialization { get; private set; }
        public string? OrganizationName { get; private set; }

        public virtual AppUser User { get; protected set; } = null!;
    }
}
