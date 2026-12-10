using QuizMate.Application.Abstractions;
using QuizMate.Domain.Classrooms.Entities;

namespace QuizMate.Application.Classrooms
{
    internal interface IClassroomPermissionChecker : IFeatureService
    {
        void EnsureCanManage(Classroom classroom);

        Task<Classroom> EnsureCanManageAsync(int classroomId, CancellationToken cancellationToken);

        Task<Classroom> EnsureCanAccessAsync(int classroomId, CancellationToken cancellationToken);
    }
}
