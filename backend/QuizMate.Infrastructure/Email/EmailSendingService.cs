using System.Net;
using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Account.Repositories;
using QuizMate.Domain.Analytics.Repositories;
using QuizMate.Domain.Enums;
using Microsoft.Extensions.Options;
using QuizMate.Application.Abstractions.Email;
using QuizMate.Domain.Analytics.Entities;
using QuizMate.Domain.Common;
using QuizMate.Domain.Email.Entities;
using QuizMate.Domain.Email.Repositories;
using QuizMate.Infrastructure.Settings;

namespace QuizMate.Infrastructure.Email
{
    public sealed class EmailSendingService : IEmailSendingService
    {
        private const string FinalDigestFailure = "Final delivery failure";
        private const string ManagedChildUpgradeTemplateKey = "managed-child-upgrade";

        private readonly IParentWeeklyDigestRepository _parentWeeklyDigestRepo;
        private readonly IParentStudentLinkRepository _parentStudentLinkRepo;
        private readonly IEmailSender _emailSender;
        private readonly IOutboundEmailRepository _outboundEmailRepo;
        private readonly IUnitOfWork _unitOfWork;
        private readonly EmailSettings _settings;
        private readonly TimeProvider _timeProvider;

        public EmailSendingService(IEmailSender emailSender
            , IParentWeeklyDigestRepository parentWeeklyDigestRepo
            , IParentStudentLinkRepository parentStudentLinkRepo
            , IOutboundEmailRepository outboundEmailRepo
            , IUnitOfWork unitOfWork
            , IOptions<EmailSettings> settings
            , TimeProvider timeProvider)
        {
            _parentWeeklyDigestRepo = parentWeeklyDigestRepo;
            _parentStudentLinkRepo = parentStudentLinkRepo;
            _emailSender = emailSender;
            _outboundEmailRepo = outboundEmailRepo;
            _unitOfWork = unitOfWork;
            _settings = settings.Value;
            _timeProvider = timeProvider;
        }

        public async Task SendWeeklyDigestAsync(int digestId, CancellationToken cancellationToken)
        {
            // The unique parent/student/week row is also the delivery identity.
            var key = ParentWeeklyDigest.EmailKey(digestId);
            var attempts = await _outboundEmailRepo.GetQuery(e => e.TemplateKey == key)
                .Select(e => new { e.Status, e.ErrorMessage })
                .ToListAsync(cancellationToken);
            if (attempts.Any(e => e.Status == OutboundEmailStatus.Sent || e.ErrorMessage == FinalDigestFailure) || attempts.Count >= 4)
            {
                return;
            }

            var digest = await _parentWeeklyDigestRepo.GetQuery(d => d.Id == digestId)
                .Select(d => new { d.ParentId, d.StudentId, d.Parent.Email, d.Parent.PreferredLocale })
                .SingleOrDefaultAsync(cancellationToken);
            if (digest == null || string.IsNullOrWhiteSpace(digest.Email)
                || !await _parentStudentLinkRepo.HasActiveLinkAsync(digest.ParentId, digest.StudentId, cancellationToken))
            {
                return;
            }

            var vi = digest.PreferredLocale.StartsWith("vi", StringComparison.OrdinalIgnoreCase);
            var subject = vi ? "QuizMate · Báo cáo tuần đã sẵn sàng" : "QuizMate · Your weekly report is ready";
            var label = vi ? "Xem báo cáo" : "View weekly report";
            var url = $"{_settings.FrontendBaseUrl.TrimEnd('/')}/family?digestId={digestId}";
            var message = new EmailMessage(digest.Email
                , subject
                , $"<p><a href=\"{WebUtility.HtmlEncode(url)}\">{label}</a></p>"
                , $"{label}: {url}"
                , IdempotencyKey: key);
            EmailSendResult result;
            try
            {
                result = await _emailSender.SendAsync(message, cancellationToken);
            }
            catch (Exception ex) when (!cancellationToken.IsCancellationRequested)
            {
                result = new EmailSendResult(false, _emailSender.ProviderName, ErrorMessage: ex.GetType().Name);
            }

            var permanent = result.ErrorMessage is "HTTP 400" or "HTTP 401" or "HTTP 403" or "HTTP 422"
                || result.ErrorMessage?.StartsWith("Invalid recipient email", StringComparison.Ordinal) == true;
            _outboundEmailRepo.Add(result.IsSuccess
                ? OutboundEmail.RecordSent(digest.ParentId, digest.Email, subject, key, result.Provider
                    , result.ProviderMessageId, _timeProvider.GetUtcNow().UtcDateTime)
                : OutboundEmail.RecordFailed(digest.ParentId, digest.Email, subject, key, result.Provider
                    , permanent || attempts.Count == 3 ? FinalDigestFailure : "Temporary delivery failure"));
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            if (!result.IsSuccess && !permanent)
            {
                throw new InvalidOperationException("Weekly digest delivery failed.");
            }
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
            var actionUrl = $"{baseUrl}/account/complete-upgrade#token={Uri.EscapeDataString(rawToken)}";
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
