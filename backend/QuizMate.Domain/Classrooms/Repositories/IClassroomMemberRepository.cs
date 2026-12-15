using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Classrooms.Repositories
{
    public sealed record ClassroomStudent(int StudentId, string UserName, string DisplayName);

    public interface IClassroomMemberRepository : IRepository<ClassroomMember>
    {
        Task<ClassroomMember?> FindAsync(int classroomId, int studentId, CancellationToken cancellationToken);

        Task<bool> IsActiveMemberAsync(int classroomId, int studentId, CancellationToken cancellationToken);

        IQueryable<ClassroomMember> GetByClassroomQuery(int classroomId, bool includePending);

        IQueryable<int> GetActiveClassroomIdsQuery(int studentId);

        Task<List<ClassroomStudent>> ListActiveStudentsAsync(int classroomId, CancellationToken cancellationToken);

        Task<List<int>> GetActiveStudentIdsAsync(int classroomId, CancellationToken cancellationToken);

        Task<int> CountActiveByClassroomAsync(int classroomId, IReadOnlyCollection<int> studentIds, CancellationToken cancellationToken);
    }
}
