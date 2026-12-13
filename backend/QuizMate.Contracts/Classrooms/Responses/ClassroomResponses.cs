using System.Linq.Expressions;
using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Contracts.Classrooms.Responses
{
    public sealed class ClassroomResponse
    {
        public int Id { get; set; }
        public int TeacherId { get; set; }
        public string TeacherDisplayName { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string EducationStage { get; set; } = string.Empty;
        public int? CurriculumId { get; set; }
        public int? GradeId { get; set; }
        public int? SubjectId { get; set; }
        public string? SubjectName { get; set; }
        public string JoinCode { get; set; } = string.Empty;
        public bool RequireApproval { get; set; }
        public bool IsArchived { get; set; }
        public string? MembershipStatus { get; set; }
        public int ActiveMemberCount { get; set; }
        public int PendingMemberCount { get; set; }
        public int GroupCount { get; set; }
        public DateTime CreatedAt { get; set; }

        public static Expression<Func<Classroom, ClassroomResponse>> GetSelection(int? studentId = null) =>
            classroom => new ClassroomResponse
            {
                Id = classroom.Id,
                TeacherId = classroom.TeacherId,
                TeacherDisplayName = classroom.Teacher.DisplayName,
                Name = classroom.Name,
                Description = classroom.Description,
                EducationStage = classroom.EducationStage.ToString(),
                CurriculumId = classroom.CurriculumId,
                GradeId = classroom.GradeId,
                SubjectId = classroom.SubjectId,
                SubjectName = classroom.Subject != null ? classroom.Subject.Name : null,
                JoinCode = classroom.JoinCode,
                RequireApproval = classroom.RequireApproval,
                IsArchived = classroom.IsArchived,
                MembershipStatus = studentId == null ? null : classroom.Members
                    .Where(member => member.StudentId == studentId)
                    .Select(member => member.Status.ToString())
                    .FirstOrDefault(),
                ActiveMemberCount = classroom.Members.Count(member => member.Status == ClassroomMemberStatus.Active),
                PendingMemberCount = classroom.Members.Count(member => member.Status == ClassroomMemberStatus.Pending),
                GroupCount = classroom.Groups.Count,
                CreatedAt = classroom.CreatedAt,
            };
    }

    public sealed class ClassroomMemberResponse
    {
        public int Id { get; set; }
        public int ClassroomId { get; set; }
        public int StudentId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public string DisplayName { get; set; } = string.Empty;
        public string AvatarUrl { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public DateTime JoinedAt { get; set; }

        public static Expression<Func<ClassroomMember, ClassroomMemberResponse>> GetSelection() =>
            member => new ClassroomMemberResponse
            {
                Id = member.Id,
                ClassroomId = member.ClassroomId,
                StudentId = member.StudentId,
                UserName = member.Student.UserName ?? string.Empty,
                DisplayName = member.Student.DisplayName,
                AvatarUrl = member.Student.AvatarUrl,
                Status = member.Status.ToString(),
                JoinedAt = member.JoinedAt,
            };
    }

    public sealed class ClassroomGroupResponse
    {
        public int Id { get; set; }
        public int ClassroomId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public List<int> StudentIds { get; set; } = [];
        public DateTime CreatedAt { get; set; }

        public static Expression<Func<ClassroomGroup, ClassroomGroupResponse>> GetSelection() =>
            group => new ClassroomGroupResponse
            {
                Id = group.Id,
                ClassroomId = group.ClassroomId,
                Name = group.Name,
                Description = group.Description,
                StudentIds = group.GroupMembers.Select(member => member.StudentId).ToList(),
                CreatedAt = group.CreatedAt,
            };
    }

    public sealed class JoinClassroomResponse
    {
        public int ClassroomId { get; set; }
        public string ClassroomName { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
    }
}
