using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Results.Entities
{
    public class ResultSubmissionKey : Entity, IAggregateRoot
    {
        protected ResultSubmissionKey()
        {
        }

        public int UserId { get; private set; }
        public Guid ClientSubmissionId { get; private set; }
        public SubmissionKeyStatus Status { get; private set; }
        public string? SubmissionFingerprint { get; private set; }
        public int? ResultId { get; private set; }
        public DateTime CreatedAt { get; private set; }

        public virtual AppUser User { get; protected set; } = null!;
        public virtual Result? Result { get; protected set; }

        public static ResultSubmissionKey CreateCommitted(
            int userId,
            Guid clientSubmissionId,
            string submissionFingerprint,
            Result result,
            DateTime createdAt)
        {
            if (userId <= 0)
            {
                throw new ArgumentOutOfRangeException(nameof(userId));
            }
            if (clientSubmissionId == Guid.Empty)
            {
                throw new ArgumentException("Client submission ID must not be empty.", nameof(clientSubmissionId));
            }
            if (string.IsNullOrWhiteSpace(submissionFingerprint))
            {
                throw new ArgumentException("Submission fingerprint is required.", nameof(submissionFingerprint));
            }
            ArgumentNullException.ThrowIfNull(result);

            return new ResultSubmissionKey
            {
                UserId = userId,
                ClientSubmissionId = clientSubmissionId,
                Status = SubmissionKeyStatus.Committed,
                SubmissionFingerprint = submissionFingerprint,
                Result = result,
                CreatedAt = createdAt,
            };
        }

        public static ResultSubmissionKey CreateAborted(
            int userId,
            Guid clientSubmissionId,
            DateTime createdAt)
        {
            if (userId <= 0)
            {
                throw new ArgumentOutOfRangeException(nameof(userId));
            }
            if (clientSubmissionId == Guid.Empty)
            {
                throw new ArgumentException("Client submission ID must not be empty.", nameof(clientSubmissionId));
            }

            return new ResultSubmissionKey
            {
                UserId = userId,
                ClientSubmissionId = clientSubmissionId,
                Status = SubmissionKeyStatus.Aborted,
                CreatedAt = createdAt,
            };
        }
    }
}
