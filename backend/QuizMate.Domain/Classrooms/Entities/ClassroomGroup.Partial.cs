using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Classrooms.Entities
{
    public partial class ClassroomGroup
    {
        public static ClassroomGroup Create(int classroomId, string name, string? description = null)
        {
            if (classroomId <= 0)
            {
                throw new BadRequestException("A valid classroom is required.");
            }

            var group = new ClassroomGroup { ClassroomId = classroomId };
            group.Update(name, description);
            return group;
        }

        public void Update(string name, string? description = null)
        {
            var normalizedName = name?.Trim() ?? string.Empty;
            if (normalizedName.Length is 0 or > NameMaxLength)
            {
                throw new BadRequestException($"A group name must have 1 to {NameMaxLength} characters.");
            }

            var normalizedDescription = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
            if (normalizedDescription?.Length > DescriptionMaxLength)
            {
                throw new BadRequestException($"A group description must not exceed {DescriptionMaxLength} characters.");
            }

            Name = normalizedName;
            Description = normalizedDescription;
        }

        public void RemoveMember(int studentId) => GroupMembers.RemoveAll(member => member.StudentId == studentId);

        public void SetMembers(IEnumerable<int> studentIds)
        {
            var desired = studentIds.Distinct().ToHashSet();
            GroupMembers.RemoveAll(member => !desired.Contains(member.StudentId));

            var existingIds = GroupMembers.Select(member => member.StudentId).ToHashSet();
            foreach (var studentId in desired)
            {
                if (!existingIds.Contains(studentId))
                {
                    GroupMembers.Add(ClassroomGroupMember.Create(studentId));
                }
            }
        }
    }
}
