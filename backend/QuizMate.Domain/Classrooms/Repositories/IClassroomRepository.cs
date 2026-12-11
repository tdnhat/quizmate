using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Classrooms.Repositories
{
    public interface IClassroomRepository : IRepository<Classroom>
    {
        Task<Classroom?> FindByIdAsync(int id, CancellationToken cancellationToken);

        Task<Classroom?> FindByJoinCodeAsync(string joinCode, CancellationToken cancellationToken);

        Task<bool> JoinCodeExistsAsync(string joinCode, CancellationToken cancellationToken);

        IQueryable<Classroom> GetManagedByQuery(int teacherId, bool isAdmin);

        IQueryable<Classroom> GetEnrolledByStudentQuery(int studentId);
    }
}
