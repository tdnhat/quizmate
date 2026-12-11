using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Classrooms.Repositories
{
    public interface IClassroomGroupRepository : IRepository<ClassroomGroup>
    {
        Task<ClassroomGroup?> GetWithMembersAsync(int groupId, CancellationToken cancellationToken);

        Task<bool> ExistsInClassroomAsync(int groupId, int classroomId, CancellationToken cancellationToken);

        Task<ClassroomGroup?> FindInClassroomAsync(int groupId, int classroomId, CancellationToken cancellationToken);

        IQueryable<ClassroomGroup> GetByClassroomQuery(int classroomId);

        Task<List<ClassroomGroup>> ListWithStudentAsync(int classroomId, int studentId, CancellationToken cancellationToken);
    }
}
