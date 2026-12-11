using System.Net;
using Microsoft.Extensions.Options;
using QuizMate.Application.Abstractions.Email;
using QuizMate.Domain.Common;
using QuizMate.Domain.Email.Entities;
using QuizMate.Domain.Email.Repositories;
using QuizMate.Infrastructure.Settings;

namespace QuizMate.Infrastructure.Email
{
    public sealed class EmailSendingService : IEmailSendingService
    {
        private const string ManagedChildUpgradeTemplateKey = "managed-child-upgrade";

        private readonly IEmailSender _emailSender;
        private readonly IOutboundEmailRepository _outboundEmailRepo;
        private readonly IUnitOfWork _unitOfWork;
        private readonly EmailSettings _settings;
        private readonly TimeProvider _timeProvider;

        public EmailSendingService(IEmailSender emailSender
            , IOutboundEmailRepository outboundEmailRepo
            , IUnitOfWork unitOfWork
            , IOptions<EmailSettings> settings
            , TimeProvider timeProvider)
        {
            _emailSender = emailSender;
            _outboundEmailRepo = outboundEmailRepo;
            _unitOfWork = unitOfWork;
            _settings = settings.Value;
            _timeProvider = timeProvider;
        }

        public async Task<EmailSendResult> SendManagedChildUpgradeAsync(int childUserId
            , string recipientEmail
            , string childDisplayName
            , string parentDisplayName
            , string rawToken
            , string locale
            , CancellationToken cancellationToken = default)
        {
            var baseUrl = _settings.FrontendBaseUrl.TrimEnd('/');
            var actionUrl = $"{baseUrl}/account/complete-upgrade?token={Uri.EscapeDataString(rawToken)}";
            var now = _timeProvider.GetUtcNow().UtcDateTime;
            var isVietnamese = locale.StartsWith("vi", StringComparison.OrdinalIgnoreCase);

            var subject = isVietnamese
                ? "Hoàn tất nâng cấp tài khoản QuizMate của bạn"
                : "Complete your QuizMate account upgrade";

            var encodedChild = WebUtility.HtmlEncode(childDisplayName);
            var encodedParent = WebUtility.HtmlEncode(parentDisplayName);
            var encodedUrl = WebUtility.HtmlEncode(actionUrl);

            var htmlBody = isVietnamese
                ? $"""
                  <p>Xin chào {encodedChild},</p>
                  <p>{encodedParent} đã yêu cầu nâng cấp tài khoản QuizMate của bạn thành tài khoản độc lập.</p>
                  <p>Nhấn vào liên kết bên dưới để xác nhận email này và đặt mật khẩu mới cho riêng bạn (hiệu lực trong 72 giờ):</p>
                  <p><a href="{encodedUrl}">Hoàn tất nâng cấp tài khoản</a></p>
                  <p>Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email này.</p>
                  <p>© {now.Year} QuizMate</p>
                  """
                : $"""
                  <p>Hi {encodedChild},</p>
                  <p>{encodedParent} requested to upgrade your QuizMate account to an independent account.</p>
                  <p>Click the link below to confirm this email address and set your own password (valid for 72 hours):</p>
                  <p><a href="{encodedUrl}">Complete account upgrade</a></p>
                  <p>If you did not expect this request, you can ignore this email.</p>
                  <p>© {now.Year} QuizMate</p>
                  """;

            var plainTextBody = isVietnamese
                ? $"Xin chào {childDisplayName},\n\n{parentDisplayName} đã yêu cầu nâng cấp tài khoản QuizMate của bạn thành tài khoản độc lập.\nMở liên kết sau để xác nhận email và đặt mật khẩu mới (hiệu lực 72 giờ):\n{actionUrl}\n\n© {now.Year} QuizMate"
                : $"Hi {childDisplayName},\n\n{parentDisplayName} requested to upgrade your QuizMate account to an independent account.\nOpen the link below to confirm this email and set your own password (valid for 72 hours):\n{actionUrl}\n\n© {now.Year} QuizMate";

            var message = new EmailMessage(recipientEmail, subject, htmlBody, plainTextBody);
            var result = await _emailSender.SendAsync(message, cancellationToken);

            var auditEntry = result.IsSuccess
                ? OutboundEmail.RecordSent(childUserId
                    , recipientEmail
                    , subject
                    , ManagedChildUpgradeTemplateKey
                    , result.Provider
                    , result.ProviderMessageId
                    , now)
                : OutboundEmail.RecordFailed(childUserId
                    , recipientEmail
                    , subject
                    , ManagedChildUpgradeTemplateKey
                    , result.Provider
                    , result.ErrorMessage);

            _outboundEmailRepo.Add(auditEntry);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return result;
        }
    }
}
