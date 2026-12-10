using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Classrooms.Repositories
{
    public interface IClassroomGroupRepository : IRepository<ClassroomGroup>
    {
        Task<ClassroomGroup?> GetWithMembersAsync(int groupId, CancellationToken cancellationToken);
    }
}
