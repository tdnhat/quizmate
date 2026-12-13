namespace QuizMate.Application.Abstractions.Email
{
    public sealed record EmailMessage(string To
        , string Subject
        , string HtmlBody
        , string PlainTextBody
        , string? ReplyTo = null
        , string? IdempotencyKey = null);

    public sealed record EmailSendResult(bool IsSuccess
        , string Provider
        , string? ProviderMessageId = null
        , string? ErrorMessage = null);

    public interface IEmailSender
    {
        string ProviderName { get; }

        Task<EmailSendResult> SendAsync(EmailMessage message, CancellationToken cancellationToken = default);
    }

    public interface IEmailSendingService
    {
        Task SendWeeklyDigestAsync(int digestId, CancellationToken cancellationToken);

        Task<EmailSendResult> SendManagedChildUpgradeAsync(int childUserId
            , string recipientEmail
            , string childDisplayName
            , string parentDisplayName
            , string rawToken
            , string locale
            , CancellationToken cancellationToken = default);
    }
}
