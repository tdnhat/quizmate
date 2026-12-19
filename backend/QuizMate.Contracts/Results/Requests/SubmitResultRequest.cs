using QuizMate.Domain.Enums;

namespace QuizMate.Contracts.Results.Requests
{
    public sealed class SubmitResultRequest
    {
        public int QuizId { get; set; }
        public int? PublishedId { get; set; }
        public ResultSource Source { get; set; } = ResultSource.Solo;
        public int? RetryOfResultId { get; set; }
        public int? AssignmentId { get; set; }
        public int? ExpectedAttemptCount { get; set; }
        public int TimeTaken { get; set; }
        public Guid? ClientSubmissionId { get; set; }
        public List<SubmitResultAnswerRequest> ResultAnswers { get; set; } = null!;
    }
}
