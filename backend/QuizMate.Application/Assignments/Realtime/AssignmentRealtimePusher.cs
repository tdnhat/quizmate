using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Domain.Assignments.Entities;
using QuizMate.Domain.Assignments.Repositories;
using QuizMate.Domain.Classrooms.Repositories;
using static QuizMate.Domain.Enums.WebSocketEnum;

namespace QuizMate.Application.Assignments.Realtime
{
    internal sealed class AssignmentRealtimePusher : IAssignmentRealtimePusher
    {
        private readonly IAssignmentRepository _assignmentRepo;
        private readonly IClassroomMemberRepository _classroomMemberRepo;
        private readonly IAccountRealtimePusher _accountRealtimePusher;
        private readonly ILogger<AssignmentRealtimePusher> _logger;

        public AssignmentRealtimePusher(IAssignmentRepository assignmentRepo
            , IClassroomMemberRepository classroomMemberRepo
            , IAccountRealtimePusher accountRealtimePusher
            , ILogger<AssignmentRealtimePusher> logger)
        {
            _assignmentRepo = assignmentRepo;
            _classroomMemberRepo = classroomMemberRepo;
            _accountRealtimePusher = accountRealtimePusher;
            _logger = logger;
        }

        public async Task<HashSet<int>> RecipientsAsync(int id, CancellationToken cancellationToken)
        {
            var row = await _assignmentRepo.GetQuery(a => a.Id == id)
                .Select(a => new
                {
                    a.ClassroomId,
                    a.Classroom.TeacherId,
                    a.Classroom.IsArchived,
                    a.TargetType,
                    a.TargetStudentIds,
                    GroupIds = a.TargetGroup == null ? new List<int>()
                        : a.TargetGroup.GroupMembers.Select(m => m.StudentId).ToList(),
                })
                .FirstOrDefaultAsync(cancellationToken);
            if (row == null)
            {
                return [];
            }

            var recipients = new HashSet<int> { row.TeacherId };
            if (!row.IsArchived)
            {
                var targets = Assignment.ResolveExplicitTargetIds(row.TargetType, row.GroupIds, row.TargetStudentIds);
                var active = await _classroomMemberRepo.GetActiveStudentIdsAsync(row.ClassroomId, cancellationToken);
                recipients.UnionWith(active.Where(id => targets == null || targets.Contains(id)));
            }
            return recipients;
        }

        public async Task NotifyAssignmentAsync(int id, HashSet<int>? previous = null, int? submitterId = null)
        {
            try
            {
                var current = await RecipientsAsync(id, CancellationToken.None);
                if (submitterId.HasValue)
                {
                    var teacher = await _assignmentRepo.GetQuery(a => a.Id == id)
                        .Select(a => a.Classroom.TeacherId)
                        .FirstOrDefaultAsync();
                    current.IntersectWith([teacher, submitterId.Value]);
                }
                await _accountRealtimePusher.NotifyAsync(current, MessageContentType.AssignmentsChanged);
                if (previous != null)
                {
                    await _accountRealtimePusher.NotifyAsync(previous.Except(current), MessageContentType.AccessChanged);
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Could not resolve assignment recipients after commit");
            }
        }
    }
}
