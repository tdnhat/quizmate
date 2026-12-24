using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Quizzes.Entities;

public sealed record ExamSettings(
    int? MaxAttempts = null,
    DateTimeOffset? OpensAt = null,
    DateTimeOffset? ClosesAt = null,
    bool RequireLogin = false,
    bool MonitorFocus = false,
    bool ShuffleQuestions = false,
    bool ShuffleAnswers = false,
    bool ShowScore = true,
    string AnswerRelease = "immediate",
    decimal? EstimatedDifficulty = null,
    int? ExpectedCompletion = null)
{
    public void Validate()
    {
        if (EstimatedDifficulty is < 0 or > 10 || ExpectedCompletion is < 0 or > 100)
            throw new BadRequestException("Difficulty must be between 0 and 10 and completion between 0 and 100 percent.");
        if (MaxAttempts is < 1 or > 1000 || (MaxAttempts.HasValue && !RequireLogin))
            throw new BadRequestException("An attempt limit requires sign-in and must be between 1 and 1000.");
        if (OpensAt.HasValue != ClosesAt.HasValue || OpensAt >= ClosesAt)
            throw new BadRequestException("The exam must open before it closes.");
        if (AnswerRelease is not ("immediate" or "afterClose" or "never")
            || (AnswerRelease == "afterClose" && !ClosesAt.HasValue)
            || (!ShowScore && AnswerRelease == "immediate"))
            throw new BadRequestException("Invalid answer release policy.");
    }

    public bool IsOpen(DateTimeOffset now) => !OpensAt.HasValue || (now >= OpensAt && now < ClosesAt);
    public bool RevealAnswers(DateTimeOffset now) => AnswerRelease == "immediate"
        || (AnswerRelease == "afterClose" && now >= ClosesAt);
    public bool RevealScore(DateTimeOffset now) => ShowScore || RevealAnswers(now)
        || (ClosesAt.HasValue && now >= ClosesAt);
}
