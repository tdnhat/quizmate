using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Account.Entities
{
    public partial class EmailActionToken
    {
        public static EmailActionToken Create(int userId
            , EmailActionType actionType
            , string targetEmail
            , string tokenHash
            , DateTime expiresAt)
        {
            if (userId <= 0)
            {
                throw new BadRequestException("A valid user is required.");
            }

            var normalizedEmail = targetEmail?.Trim() ?? string.Empty;
            if (normalizedEmail.Length is 0 or > TargetEmailMaxLength)
            {
                throw new BadRequestException("A valid target email is required.");
            }

            var normalizedHash = tokenHash?.Trim() ?? string.Empty;
            if (normalizedHash.Length is 0 or > TokenHashMaxLength)
            {
                throw new BadRequestException("A valid token hash is required.");
            }

            return new EmailActionToken
            {
                UserId = userId,
                ActionType = actionType,
                TargetEmail = normalizedEmail,
                TokenHash = normalizedHash,
                ExpiresAt = expiresAt,
            };
        }

        public bool IsActive(DateTime now) =>
            CompletedAt == null && RevokedAt == null && ExpiresAt > now;

        public void MarkCompleted(DateTime now) => CompletedAt = now;

        public void Revoke(DateTime now)
        {
            if (CompletedAt == null && RevokedAt == null)
            {
                RevokedAt = now;
            }
        }
    }
}
