using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Identity;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Caching;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Account.Jobs;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Account.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Constants;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Account.Commands.Family
{
    internal sealed class FamilyCommandService : IFamilyCommandService
    {
        private const string InviteAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        private static readonly TimeSpan InviteLifetime = TimeSpan.FromHours(24);

        private readonly UserManager<AppUser> _userManager;
        private readonly IParentStudentLinkRepository _parentStudentLinkRepo;
        private readonly IEmailActionTokenRepository _emailActionTokenRepo;
        private readonly IStudentProfileRepository _studentProfileRepo;
        private readonly ICurriculumRepository _curriculumRepo;
        private readonly IGradeRepository _gradeRepo;
        private readonly IUserSecurityStampCache _userSecurityStampCache;
        private readonly ICurrentUser _currentUser;
        private readonly IUnitOfWork _unitOfWork;
        private readonly TimeProvider _timeProvider;
        private readonly SendManagedChildUpgradeEmailJob _sendUpgradeEmailJob;
        private readonly ILogger<FamilyCommandService> _logger;
        private readonly IBackgroundJobManager? _backgroundJobManager;

        public FamilyCommandService(UserManager<AppUser> userManager
            , IParentStudentLinkRepository parentStudentLinkRepo
            , IEmailActionTokenRepository emailActionTokenRepo
            , IStudentProfileRepository studentProfileRepo
            , ICurriculumRepository curriculumRepo
            , IGradeRepository gradeRepo
            , IUserSecurityStampCache userSecurityStampCache
            , ICurrentUser currentUser
            , IUnitOfWork unitOfWork
            , TimeProvider timeProvider
            , SendManagedChildUpgradeEmailJob sendUpgradeEmailJob
            , ILogger<FamilyCommandService> logger
            , IBackgroundJobManager? backgroundJobManager = null)
        {
            _userManager = userManager;
            _parentStudentLinkRepo = parentStudentLinkRepo;
            _emailActionTokenRepo = emailActionTokenRepo;
            _studentProfileRepo = studentProfileRepo;
            _curriculumRepo = curriculumRepo;
            _gradeRepo = gradeRepo;
            _userSecurityStampCache = userSecurityStampCache;
            _currentUser = currentUser;
            _unitOfWork = unitOfWork;
            _timeProvider = timeProvider;
            _sendUpgradeEmailJob = sendUpgradeEmailJob;
            _logger = logger;
            _backgroundJobManager = backgroundJobManager;
        }

        public async Task<FamilyInviteResponse> CreateInviteCodeAsync(CancellationToken cancellationToken)
        {
            EnsureParentRole();
            var now = _timeProvider.GetUtcNow().UtcDateTime;
            var code = GenerateInviteCode(8);
            var link = ParentStudentLink.CreateInvite(_currentUser.Id, code, now, InviteLifetime);

            _parentStudentLinkRepo.Add(link);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return new FamilyInviteResponse
            {
                LinkId = link.Id,
                InviteCode = link.InviteCode!,
                ExpiresAt = link.InviteExpiresAt!.Value,
            };
        }

        public async Task<ParentStudentLinkResponse> AcceptInviteAsync(AcceptFamilyInviteRequest request, CancellationToken cancellationToken)
        {
            EnsureStudentRole();
            var now = _timeProvider.GetUtcNow().UtcDateTime;

            var link = await _parentStudentLinkRepo.FindPendingByInviteCodeAsync(request.InviteCode, cancellationToken)
                ?? throw new NotFoundException("Invite code not found or already used.");

            if (await _parentStudentLinkRepo.HasActiveLinkAsync(link.ParentId, _currentUser.Id, cancellationToken))
            {
                throw new ConflictException("You are already linked with this parent.");
            }

            link.AcceptInvite(_currentUser.Id, now);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return new ParentStudentLinkResponse
            {
                LinkId = link.Id,
                ParentId = link.ParentId,
                StudentId = link.StudentId!.Value,
                LinkType = link.LinkType.ToString(),
                Status = link.Status.ToString(),
                LinkedAt = link.LinkedAt,
            };
        }

        public async Task<ManagedChildResponse> CreateManagedChildAsync(CreateManagedChildRequest request, CancellationToken cancellationToken)
        {
            EnsureParentRole();

            if (request.CurriculumId.HasValue && !await _curriculumRepo.ExistsAsync(request.CurriculumId.Value, cancellationToken))
            {
                throw new NotFoundException("Curriculum not found.");
            }

            if (request.GradeId.HasValue && !await _gradeRepo.ExistsAsync(request.GradeId.Value, cancellationToken))
            {
                throw new NotFoundException("Grade not found.");
            }

            var parentId = _currentUser.Id;
            var now = _timeProvider.GetUtcNow().UtcDateTime;

            var (child, link) = await _unitOfWork.ExecuteTransactionAsync(async ct =>
            {
                ct.ThrowIfCancellationRequested();
                if (await _userManager.FindByNameAsync(request.Username.Trim()) != null)
                {
                    throw AccountConflictException.DuplicateUserName();
                }

                var childUser = AppUser.CreateManagedChild(request.Username, request.DisplayName, request.PreferredLocale);
                (await _userManager.CreateAsync(childUser, request.Password)).EnsureSucceeded();
                ct.ThrowIfCancellationRequested();
                (await _userManager.AddToRolesAsync(childUser, [RoleNames.User, RoleNames.Student])).EnsureSucceeded();

                var studentProfile = StudentProfile.Create(childUser.Id
                    , request.EducationStage
                    , request.CurriculumId
                    , request.GradeId
                    , request.LearningGoal);
                _studentProfileRepo.Add(studentProfile);

                var childLink = ParentStudentLink.CreateManagedChildLink(parentId, childUser.Id, now);
                _parentStudentLinkRepo.Add(childLink);

                await _unitOfWork.SaveChangesAsync(ct);
                return (childUser, childLink);
            }, cancellationToken: cancellationToken);

            return new ManagedChildResponse
            {
                LinkId = link.Id,
                StudentId = child.Id,
                UserName = child.UserName!,
                DisplayName = child.DisplayName,
            };
        }

        public async Task ResetManagedChildPasswordAsync(int studentId
            , ResetManagedChildPasswordRequest request
            , CancellationToken cancellationToken)
        {
            EnsureParentRole();
            var child = await LoadManagedChildAsync(studentId, cancellationToken);

            cancellationToken.ThrowIfCancellationRequested();
            var resetToken = await _userManager.GeneratePasswordResetTokenAsync(child);
            (await _userManager.ResetPasswordAsync(child, resetToken, request.NewPassword)).EnsureSucceeded();
            await _userSecurityStampCache.InvalidateAsync(child.Id, cancellationToken);
        }

        public async Task UpgradeManagedChildAsync(int studentId
            , UpgradeManagedChildRequest request
            , CancellationToken cancellationToken)
        {
            EnsureParentRole();
            var normalizedEmail = request.Email.Trim();
            var now = _timeProvider.GetUtcNow().UtcDateTime;
            var rawToken = GenerateUrlSafeToken();
            var tokenHash = ComputeSha256Hex(rawToken);

            var child = await _unitOfWork.ExecuteTransactionAsync(async transactionToken =>
            {
                var (_, managedChild) = await LoadManagedChildWithLinkAsync(studentId, transactionToken);

                transactionToken.ThrowIfCancellationRequested();
                if (await _userManager.FindByEmailAsync(normalizedEmail) is { } existing && existing.Id != managedChild.Id)
                {
                    throw AccountConflictException.DuplicateEmail();
                }

                var pendingTokens = await _emailActionTokenRepo.GetPendingByUserAndActionAsync(managedChild.Id
                    , EmailActionType.ManagedChildUpgrade
                    , transactionToken);
                foreach (var pending in pendingTokens)
                {
                    pending.Revoke(now);
                }

                var actionToken = EmailActionToken.Create(managedChild.Id
                    , EmailActionType.ManagedChildUpgrade
                    , normalizedEmail
                    , tokenHash
                    , now.AddHours(72));
                _emailActionTokenRepo.Add(actionToken);
                await _unitOfWork.SaveChangesAsync(transactionToken);
                return managedChild;
            }, cancellationToken: cancellationToken);

            var parentUser = await _userManager.FindByIdAsync(_currentUser.Id.ToString(CultureInfo.InvariantCulture));
            var parentDisplayName = parentUser?.DisplayName ?? _currentUser.UserName;
            await DispatchUpgradeEmailAsync(child.Id
                , normalizedEmail
                , child.DisplayName
                , parentDisplayName
                , rawToken
                , child.PreferredLocale
                , cancellationToken);
        }

        public async Task CompleteManagedChildUpgradeAsync(CompleteManagedChildUpgradeRequest request
            , CancellationToken cancellationToken)
        {
            var now = _timeProvider.GetUtcNow().UtcDateTime;
            var tokenHash = ComputeSha256Hex(request.Token.Trim());
            var actionToken = await _emailActionTokenRepo.FindByTokenHashAsync(tokenHash, cancellationToken);
            if (actionToken == null || actionToken.ActionType != EmailActionType.ManagedChildUpgrade || !actionToken.IsActive(now))
            {
                throw new BadRequestException("Invalid or expired upgrade token.");
            }

            var childId = actionToken.UserId;
            await _unitOfWork.ExecuteTransactionAsync(async transactionToken =>
            {
                var child = await _userManager.FindByIdAsync(childId.ToString(CultureInfo.InvariantCulture))
                    ?? throw new BadRequestException("Invalid or expired upgrade token.");
                if (!child.IsManagedChild)
                {
                    throw new BadRequestException("This child account has already been upgraded to an independent account.");
                }

                transactionToken.ThrowIfCancellationRequested();
                if (await _userManager.FindByEmailAsync(actionToken.TargetEmail) is { } existing && existing.Id != child.Id)
                {
                    throw AccountConflictException.DuplicateEmail();
                }

                var resetToken = await _userManager.GeneratePasswordResetTokenAsync(child);
                (await _userManager.ResetPasswordAsync(child, resetToken, request.NewPassword)).EnsureSucceeded();

                child.UpgradeManagedChild(actionToken.TargetEmail);
                (await _userManager.UpdateAsync(child)).EnsureSucceeded();
                // A new security stamp ends the sessions signed in while the parent managed the account.
                (await _userManager.UpdateSecurityStampAsync(child)).EnsureSucceeded();

                var link = await _parentStudentLinkRepo.FindActiveManagedChildLinkByStudentIdAsync(child.Id, transactionToken);
                link?.ConvertToOrdinaryLink();

                var trackedToken = await _emailActionTokenRepo.FindByTokenHashAsync(tokenHash, transactionToken);
                trackedToken?.MarkCompleted(now);

                await _unitOfWork.SaveChangesAsync(transactionToken);
            }, cancellationToken: cancellationToken);

            await _userSecurityStampCache.InvalidateAsync(childId, cancellationToken);
        }

        public async Task RevokeLinkAsync(int linkId, CancellationToken cancellationToken)
        {
            var link = await _parentStudentLinkRepo.FindByIdAsync(linkId, cancellationToken)
                ?? throw new NotFoundException("Parent-student link not found.");

            link.Revoke(_currentUser.Id, _currentUser.IsAdmin);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        private async Task<AppUser> LoadManagedChildAsync(int studentId, CancellationToken cancellationToken) =>
            (await LoadManagedChildWithLinkAsync(studentId, cancellationToken)).Child;

        private async Task<(ParentStudentLink Link, AppUser Child)> LoadManagedChildWithLinkAsync(int studentId
            , CancellationToken cancellationToken)
        {
            var link = await _parentStudentLinkRepo.FindActiveManagedChildLinkAsync(_currentUser.Id, studentId, cancellationToken)
                ?? throw new NotFoundException("Managed child account not found.");

            cancellationToken.ThrowIfCancellationRequested();
            var child = await _userManager.FindByIdAsync(link.StudentId!.Value.ToString(CultureInfo.InvariantCulture))
                ?? throw new NotFoundException("Managed child account not found.");

            if (!child.IsManagedChild)
            {
                throw new BadRequestException("This child account has already been upgraded to an independent account.");
            }

            return (link, child);
        }

        private void EnsureParentRole()
        {
            if (!_currentUser.IsAdmin && !_currentUser.IsInRole(RoleNames.Parent))
            {
                throw new ForbiddenException("Only parent accounts can perform this action.");
            }
        }

        private void EnsureStudentRole()
        {
            if (!_currentUser.IsAdmin && !_currentUser.IsInRole(RoleNames.Student))
            {
                throw new ForbiddenException("Only student accounts can accept parent invites.");
            }
        }

        private async Task DispatchUpgradeEmailAsync(int childUserId
            , string recipientEmail
            , string childDisplayName
            , string parentDisplayName
            , string rawToken
            , string locale
            , CancellationToken cancellationToken)
        {
            if (_backgroundJobManager != null)
            {
                try
                {
                    _backgroundJobManager.Enqueue<SendManagedChildUpgradeEmailJob>(job => job.ExecuteAsync(childUserId
                        , recipientEmail
                        , childDisplayName
                        , parentDisplayName
                        , rawToken
                        , locale
                        , CancellationToken.None));
                    return;
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Could not enqueue upgrade email for user {UserId}", childUserId);
                }
            }

            await _sendUpgradeEmailJob.ExecuteAsync(childUserId
                , recipientEmail
                , childDisplayName
                , parentDisplayName
                , rawToken
                , locale
                , cancellationToken);
        }

        private static string GenerateUrlSafeToken()
        {
            var bytes = RandomNumberGenerator.GetBytes(32);
            return Convert.ToBase64String(bytes)
                .Replace('+', '-')
                .Replace('/', '_')
                .TrimEnd('=');
        }

        private static string ComputeSha256Hex(string rawToken)
        {
            var hash = SHA256.HashData(Encoding.UTF8.GetBytes(rawToken));
            return Convert.ToHexString(hash);
        }

        private static string GenerateInviteCode(int length)
        {
            Span<char> chars = stackalloc char[length];
            for (var index = 0; index < length; index++)
            {
                chars[index] = InviteAlphabet[RandomNumberGenerator.GetInt32(InviteAlphabet.Length)];
            }

            return new string(chars);
        }
    }
}
