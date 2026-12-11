using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Account.Entities
{
    public partial class ParentStudentLink
    {
        public static ParentStudentLink CreateInvite(int parentId
            , string inviteCode
            , DateTime now
            , TimeSpan lifetime)
        {
            if (parentId <= 0)
            {
                throw new BadRequestException("A valid parent user is required.");
            }

            var normalizedCode = (inviteCode?.Trim() ?? string.Empty).ToUpperInvariant();
            if (normalizedCode.Length is 0 or > InviteCodeMaxLength)
            {
                throw new BadRequestException("A valid invite code is required.");
            }

            return new ParentStudentLink
            {
                ParentId = parentId,
                StudentId = null,
                LinkType = ParentStudentLinkType.Invited,
                Status = ParentStudentLinkStatus.Pending,
                InviteCode = normalizedCode,
                InviteExpiresAt = now.Add(lifetime),
                LinkedAt = null,
            };
        }

        public static ParentStudentLink CreateManagedChildLink(int parentId, int studentId, DateTime now)
        {
            if (parentId <= 0 || studentId <= 0 || parentId == studentId)
            {
                throw new BadRequestException("Parent and student must be distinct valid users.");
            }

            return new ParentStudentLink
            {
                ParentId = parentId,
                StudentId = studentId,
                LinkType = ParentStudentLinkType.ManagedChild,
                Status = ParentStudentLinkStatus.Active,
                InviteCode = null,
                InviteExpiresAt = null,
                LinkedAt = now,
            };
        }

        public void AcceptInvite(int studentId, DateTime now)
        {
            if (Status != ParentStudentLinkStatus.Pending || LinkType != ParentStudentLinkType.Invited)
            {
                throw new ConflictException("This invite code is no longer pending.");
            }

            if (InviteExpiresAt == null || InviteExpiresAt <= now)
            {
                throw new BadRequestException("This invite code has expired.");
            }

            if (studentId <= 0 || studentId == ParentId)
            {
                throw new BadRequestException("You cannot link your own account as a child.");
            }

            StudentId = studentId;
            Status = ParentStudentLinkStatus.Active;
            InviteCode = null;
            InviteExpiresAt = null;
            LinkedAt = now;
        }

        public void ConvertToOrdinaryLink()
        {
            if (LinkType != ParentStudentLinkType.ManagedChild)
            {
                return;
            }

            // An upgraded child is independent, so it may unlink itself like an invited student.
            LinkType = ParentStudentLinkType.Invited;
        }

        public void Revoke(int actorUserId, bool isAdmin)
        {
            if (Status == ParentStudentLinkStatus.Revoked)
            {
                return;
            }

            if (!isAdmin)
            {
                if (actorUserId != ParentId && actorUserId != StudentId)
                {
                    throw new ForbiddenException("You do not have permission to revoke this link.");
                }

                if (LinkType == ParentStudentLinkType.ManagedChild)
                {
                    if (actorUserId == StudentId)
                    {
                        throw new ForbiddenException("A managed child account cannot unlink itself from its parent.");
                    }

                    throw new ConflictException("Upgrade the managed child to an independent account before unlinking.");
                }
            }

            Status = ParentStudentLinkStatus.Revoked;
            InviteCode = null;
        }
    }
}
