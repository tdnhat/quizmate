using QuizMate.Application.Abstractions.Email;
using QuizMate.Application.Abstractions.Jobs;

namespace QuizMate.Application.Account.Jobs
{
    public sealed class SendManagedChildUpgradeEmailJob : BaseJob
    {
        private readonly IEmailSendingService _emailSendingService;
        private readonly ILogger<SendManagedChildUpgradeEmailJob> _logger;

        public SendManagedChildUpgradeEmailJob(IEmailSendingService emailSendingService
            , ILogger<SendManagedChildUpgradeEmailJob> logger)
        {
            _emailSendingService = emailSendingService;
            _logger = logger;
        }

        public async Task ExecuteAsync(int childUserId
            , string recipientEmail
            , string childDisplayName
            , string parentDisplayName
            , string rawToken
            , string locale
            , CancellationToken cancellationToken)
        {
            try
            {
                var result = await _emailSendingService.SendManagedChildUpgradeAsync(childUserId
                    , recipientEmail
                    , childDisplayName
                    , parentDisplayName
                    , rawToken
                    , locale
                    , cancellationToken);

                if (!result.IsSuccess)
                {
                    _logger.LogWarning("Managed child upgrade email for user {UserId} via {Provider} failed: {Error}"
                        , childUserId
                        , result.Provider
                        , result.ErrorMessage);
                }
            }
            catch (Exception ex) when (ex is not OperationCanceledException || !cancellationToken.IsCancellationRequested)
            {
                _logger.LogError(ex, "Background job {JobName} failed for user {UserId}", nameof(SendManagedChildUpgradeEmailJob), childUserId);
                throw;
            }
        }
    }
}
