using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Analytics.Entities
{
    public partial class ParentWeeklyDigest
    {
        public static ParentWeeklyDigest Create(int parentId
            , int studentId
            , DateTime weekStartUtc
            , DateTime weekEndUtc
            , int totalStudySeconds
            , int quizzesCompleted
            , int assignmentsCompleted
            , decimal averagePassRate
            , string summaryJson)
        {
            if (parentId <= 0 || studentId <= 0)
            {
                throw new BadRequestException("Valid parent and student IDs are required.");
            }

            return new ParentWeeklyDigest
            {
                ParentId = parentId,
                StudentId = studentId,
                WeekStartUtc = weekStartUtc,
                WeekEndUtc = weekEndUtc,
                TotalStudySeconds = Math.Max(0, totalStudySeconds),
                QuizzesCompleted = Math.Max(0, quizzesCompleted),
                AssignmentsCompleted = Math.Max(0, assignmentsCompleted),
                AveragePassRate = Math.Clamp(Math.Round(averagePassRate, 2, MidpointRounding.AwayFromZero), 0m, 100m),
                SummaryJson = string.IsNullOrWhiteSpace(summaryJson) ? "{}" : summaryJson,
                IsRead = false,
            };
        }

        public void MarkAsRead() => IsRead = true;
    }
}
