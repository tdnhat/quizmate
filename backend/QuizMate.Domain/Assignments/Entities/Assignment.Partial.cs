using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Assignments.Entities
{
    public partial class Assignment
    {
        public static Assignment Create(int classroomId
            , int quizId
            , int publishedId
            , int createdById
            , string title
            , string? instructions
            , AssignmentTargetType targetType
            , int? targetGroupId
            , IEnumerable<int>? targetStudentIds
            , AssignmentMode mode
            , DateTime? startAt
            , DateTime? dueAt
            , int? maxAttempts
            , bool shuffleQuestions
            , bool shuffleAnswers
            , bool showCorrectAnswersAfterDue)
        {
            if (classroomId <= 0 || quizId <= 0 || publishedId <= 0 || createdById <= 0)
            {
                throw new BadRequestException("Valid classroom, quiz, published copy, and teacher IDs are required.");
            }

            var assignment = new Assignment
            {
                ClassroomId = classroomId,
                QuizId = quizId,
                PublishedId = publishedId,
                CreatedById = createdById,
                Status = AssignmentStatus.Published,
            };

            assignment.ApplySettings(title
                , instructions
                , targetType
                , targetGroupId
                , targetStudentIds
                , mode
                , startAt
                , dueAt
                , maxAttempts
                , shuffleQuestions
                , shuffleAnswers
                , showCorrectAnswersAfterDue);

            return assignment;
        }

        public void Update(string title
            , string? instructions
            , AssignmentTargetType targetType
            , int? targetGroupId
            , IEnumerable<int>? targetStudentIds
            , AssignmentMode mode
            , DateTime? startAt
            , DateTime? dueAt
            , int? maxAttempts
            , bool shuffleQuestions
            , bool shuffleAnswers
            , bool showCorrectAnswersAfterDue
            , DateTime now
            , bool hasAttempts)
        {
            startAt = NormalizeUtc(startAt);
            dueAt = NormalizeUtc(dueAt);
            EnsureAnswersStayRevealed(IsAnswersRevealed(mode, showCorrectAnswersAfterDue, Status, dueAt, now), now, hasAttempts);

            ApplySettings(title
                , instructions
                , targetType
                , targetGroupId
                , targetStudentIds
                , mode
                , startAt
                , dueAt
                , maxAttempts
                , shuffleQuestions
                , shuffleAnswers
                , showCorrectAnswersAfterDue);
        }

        private void ApplySettings(string title
            , string? instructions
            , AssignmentTargetType targetType
            , int? targetGroupId
            , IEnumerable<int>? targetStudentIds
            , AssignmentMode mode
            , DateTime? startAt
            , DateTime? dueAt
            , int? maxAttempts
            , bool shuffleQuestions
            , bool shuffleAnswers
            , bool showCorrectAnswersAfterDue)
        {
            var normalizedTitle = title?.Trim() ?? string.Empty;
            if (normalizedTitle.Length is 0 or > TitleMaxLength)
            {
                throw new BadRequestException($"An assignment title must have 1 to {TitleMaxLength} characters.");
            }

            var normalizedInstructions = string.IsNullOrWhiteSpace(instructions) ? null : instructions.Trim();
            if (normalizedInstructions?.Length > InstructionsMaxLength)
            {
                throw new BadRequestException($"Assignment instructions must not exceed {InstructionsMaxLength} characters.");
            }

            if (!Enum.IsDefined(targetType))
            {
                throw new BadRequestException("Invalid assignment target type.");
            }

            if (!Enum.IsDefined(mode))
            {
                throw new BadRequestException("Invalid assignment mode.");
            }

            startAt = NormalizeUtc(startAt);
            dueAt = NormalizeUtc(dueAt);

            if (startAt.HasValue && dueAt.HasValue && dueAt.Value <= startAt.Value)
            {
                throw new BadRequestException("Due date must be after start date.");
            }

            if (maxAttempts is < 1)
            {
                throw new BadRequestException("Max attempts must be at least 1.");
            }

            var studentIdList = targetStudentIds?
                .Where(studentId => studentId > 0)
                .Distinct()
                .ToList() ?? [];

            if (targetType == AssignmentTargetType.Group && !targetGroupId.HasValue)
            {
                throw new BadRequestException("A target group ID is required when targeting a classroom group.");
            }

            if (targetType == AssignmentTargetType.SelectedStudents && studentIdList.Count == 0)
            {
                throw new BadRequestException("At least one student must be selected.");
            }

            Title = normalizedTitle;
            Instructions = normalizedInstructions;
            TargetType = targetType;
            TargetGroupId = targetType == AssignmentTargetType.Group ? targetGroupId : null;
            TargetStudentIds = targetType == AssignmentTargetType.SelectedStudents ? studentIdList : [];
            Mode = mode;
            StartAt = startAt;
            DueAt = dueAt;
            MaxAttempts = maxAttempts;
            ShuffleQuestions = shuffleQuestions;
            ShuffleAnswers = shuffleAnswers;
            ShowCorrectAnswersAfterDue = showCorrectAnswersAfterDue;
        }

        public void Close() => Status = AssignmentStatus.Closed;

        public void Reopen(DateTime now, bool hasAttempts)
        {
            EnsureAnswersStayRevealed(IsAnswersRevealed(Mode, ShowCorrectAnswersAfterDue, AssignmentStatus.Published, DueAt, now)
                , now
                , hasAttempts);
            Status = AssignmentStatus.Published;
        }

        public void EnsureSubmittable(DateTime now) =>
            EnsureSubmittable(Status, StartAt, Mode, ShowCorrectAnswersAfterDue, DueAt, now);

        public static void EnsureSubmittable(AssignmentStatus status, DateTime? startAt, AssignmentMode mode,
            bool showCorrectAnswersAfterDue, DateTime? dueAt, DateTime now)
        {
            if (status != AssignmentStatus.Published)
            {
                throw new ConflictException("This assignment is closed and no longer accepts submissions.");
            }

            if (now < startAt)
            {
                throw new BadRequestException("This assignment has not started yet.");
            }

            // Once an exam's answers are released, a new attempt could copy them.
            if (mode == AssignmentMode.Exam && IsAnswersRevealed(mode, showCorrectAnswersAfterDue, status, dueAt, now))
            {
                throw new ConflictException("This exam's answers have been released, so it no longer accepts submissions.");
            }
        }

        /// <summary>
        /// Whether the assignment targets the student. Needs <see cref="TargetGroup"/> and its members loaded
        /// (see <c>IAssignmentRepository.GetWithTargetsAsync</c>); queries use the repository's SQL form.
        /// </summary>
        public bool IsTargetedToStudent(int studentId) =>
            TargetType switch
            {
                AssignmentTargetType.Group => TargetGroup?.GroupMembers.Any(member => member.StudentId == studentId) ?? false,
                AssignmentTargetType.SelectedStudents => TargetStudentIds.Contains(studentId),
                _ => true,
            };

        /// <summary>
        /// The targeted students: <paramref name="allActiveStudentIds"/> for the whole class, otherwise the explicit targets.
        /// Needs <see cref="TargetGroup"/> and its members loaded.
        /// </summary>
        public HashSet<int> ResolveTargetedStudentIds(IEnumerable<int> allActiveStudentIds) =>
            ResolveExplicitTargetIds(TargetType
                , TargetGroup?.GroupMembers.Select(member => member.StudentId) ?? []
                , TargetStudentIds)
            ?? allActiveStudentIds.ToHashSet();

        /// <summary>The explicitly targeted students, or <c>null</c> when the assignment targets the whole class.</summary>
        public static HashSet<int>? ResolveExplicitTargetIds(AssignmentTargetType targetType
            , IEnumerable<int> groupStudentIds
            , IEnumerable<int> targetStudentIds) =>
            targetType switch
            {
                AssignmentTargetType.Group => groupStudentIds.ToHashSet(),
                AssignmentTargetType.SelectedStudents => targetStudentIds.ToHashSet(),
                _ => null,
            };

        public bool AreAnswersRevealed(DateTime now) =>
            IsAnswersRevealed(Mode, ShowCorrectAnswersAfterDue, Status, DueAt, now);

        private static bool IsAnswersRevealed(AssignmentMode mode
            , bool showCorrectAnswersAfterDue
            , AssignmentStatus status
            , DateTime? dueAt
            , DateTime now) =>
            mode == AssignmentMode.Practice
            || (showCorrectAnswersAfterDue
                && (status == AssignmentStatus.Closed || (dueAt.HasValue && now >= dueAt.Value)));

        private static DateTime? NormalizeUtc(DateTime? value) =>
            value.HasValue
                ? value.Value.Kind switch
                {
                    DateTimeKind.Utc => value.Value,
                    DateTimeKind.Local => value.Value.ToUniversalTime(),
                    _ => DateTime.SpecifyKind(value.Value, DateTimeKind.Utc),
                }
                : null;

        private void EnsureAnswersStayRevealed(bool revealedAfterChange, DateTime now, bool hasAttempts)
        {
            if (hasAttempts && AreAnswersRevealed(now) && !revealedAfterChange)
            {
                throw new ConflictException("Students have already seen this assignment's answers, so this change cannot hide them again.");
            }
        }
    }
}
