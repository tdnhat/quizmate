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
                throw new BadRequestException("Valid classroom, quiz, published copy, and creator IDs are required.");
            }

            var assignment = new Assignment
            {
                ClassroomId = classroomId,
                QuizId = quizId,
                PublishedId = publishedId,
                CreatedById = createdById,
                Status = AssignmentStatus.Published,
            };

            assignment.Update(title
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

        public void Reopen() => Status = AssignmentStatus.Published;

        public void EnsureSubmittable(DateTime now)
        {
            if (Status != AssignmentStatus.Published)
            {
                throw new ConflictException("This assignment is closed and no longer accepts submissions.");
            }

            if (StartAt.HasValue && now < StartAt.Value)
            {
                throw new BadRequestException("This assignment has not started yet.");
            }

            // Once an exam's answers are released, a new attempt could copy them.
            if (Mode == AssignmentMode.Exam && AreAnswersRevealed(now))
            {
                throw new ConflictException("This exam's answers have been released, so it no longer accepts submissions.");
            }
        }

        /// <summary>
        /// Practice assignments give feedback at once. An exam keeps correctness and explanations hidden from students until
        /// its due date passes or the teacher closes it, and never shows them when <see cref="ShowCorrectAnswersAfterDue"/> is off.
        /// </summary>
        public bool AreAnswersRevealed(DateTime now) =>
            Mode == AssignmentMode.Practice
            || (ShowCorrectAnswersAfterDue
                && (Status == AssignmentStatus.Closed || (DueAt.HasValue && now >= DueAt.Value)));
    }
}
