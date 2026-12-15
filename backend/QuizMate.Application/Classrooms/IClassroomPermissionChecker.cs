using QuizMate.Application.Abstractions;
using QuizMate.Domain.Classrooms.Entities;

namespace QuizMate.Application.Classrooms
{
    internal interface IClassroomPermissionChecker : IFeatureService
    {
        void EnsureTeacherOrAdmin();

        // Returns whether the reader can also manage the classroom.
        Task<bool> EnsureReadAccessAsync(int classroomId, CancellationToken cancellationToken);

        void EnsureCanManage(Classroom classroom);

        Task<Classroom> EnsureCanManageAsync(int classroomId, CancellationToken cancellationToken);

        Task<Classroom> EnsureCanAccessAsync(int classroomId, CancellationToken cancellationToken);
    }
}
