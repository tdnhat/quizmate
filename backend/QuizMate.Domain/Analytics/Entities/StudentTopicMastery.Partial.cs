using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Analytics.Entities
{
    public partial class StudentTopicMastery
    {
        public static StudentTopicMastery Create(int studentId
            , int subjectId
            , int topicId
            , CognitiveLevel cognitiveLevel
            , bool isCorrect
            , decimal sourceWeight
            , DateTime now)
        {
            if (studentId <= 0 || subjectId <= 0 || topicId <= 0)
            {
                throw new BadRequestException("Valid student, subject, and topic IDs are required.");
            }

            var mastery = new StudentTopicMastery
            {
                StudentId = studentId,
                SubjectId = subjectId,
                TopicId = topicId,
                CognitiveLevel = cognitiveLevel,
                MasteryScore = isCorrect ? Math.Round(100m * sourceWeight, 2, MidpointRounding.AwayFromZero) : 0m,
            };
            mastery.TotalAttempted = 1;
            mastery.TotalCorrect = isCorrect ? 1 : 0;
            mastery.WeightedScore = isCorrect ? sourceWeight : 0m;
            mastery.LastPracticedAt = now;
            return mastery;
        }

        public void RecordAttempt(bool isCorrect, decimal sourceWeight, DateTime now)
        {
            var clampedWeight = Math.Clamp(sourceWeight, 0.1m, 1m);
            TotalAttempted++;
            if (isCorrect)
            {
                TotalCorrect++;
                WeightedScore += clampedWeight;
            }

            var alpha = 0.35m * clampedWeight;
            var observation = isCorrect ? 100m : 0m;
            var updated = (MasteryScore * (1m - alpha)) + (observation * alpha);
            MasteryScore = Math.Clamp(Math.Round(updated, 2, MidpointRounding.AwayFromZero), 0m, 100m);
            LastPracticedAt = now;
        }
    }
}
