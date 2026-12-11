using System.Globalization;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Identity;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Caching;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Account.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Constants;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Account.Commands.Family
{
    internal sealed class FamilyCommandService : IFamilyCommandService
    {
        private const string InviteAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        private static readonly TimeSpan InviteLifetime = TimeSpan.FromHours(24);

        private readonly UserManager<AppUser> _userManager;
        private readonly IParentStudentLinkRepository _parentStudentLinkRepo;
        private readonly IStudentProfileRepository _studentProfileRepo;
        private readonly ICurriculumRepository _curriculumRepo;
        private readonly IGradeRepository _gradeRepo;
        private readonly IUserSecurityStampCache _userSecurityStampCache;
        private readonly ICurrentUser _currentUser;
        private readonly IUnitOfWork _unitOfWork;
        private readonly TimeProvider _timeProvider;

        public FamilyCommandService(UserManager<AppUser> userManager
            , IParentStudentLinkRepository parentStudentLinkRepo
            , IStudentProfileRepository studentProfileRepo
            , ICurriculumRepository curriculumRepo
            , IGradeRepository gradeRepo
            , IUserSecurityStampCache userSecurityStampCache
            , ICurrentUser currentUser
            , IUnitOfWork unitOfWork
            , TimeProvider timeProvider)
        {
            _userManager = userManager;
            _parentStudentLinkRepo = parentStudentLinkRepo;
            _studentProfileRepo = studentProfileRepo;
            _curriculumRepo = curriculumRepo;
            _gradeRepo = gradeRepo;
            _userSecurityStampCache = userSecurityStampCache;
            _currentUser = currentUser;
            _unitOfWork = unitOfWork;
            _timeProvider = timeProvider;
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
            await _unitOfWork.ExecuteTransactionAsync(async transactionToken =>
            {
                var (link, child) = await LoadManagedChildWithLinkAsync(studentId, transactionToken);

                transactionToken.ThrowIfCancellationRequested();
                if (await _userManager.FindByEmailAsync(request.Email.Trim()) is { } existing && existing.Id != child.Id)
                {
                    throw AccountConflictException.DuplicateEmail();
                }

                child.UpgradeManagedChild(request.Email);
                link.ConvertToOrdinaryLink();
                // A new security stamp ends the sessions signed in while the parent managed the account.
                (await _userManager.UpdateSecurityStampAsync(child)).EnsureSucceeded();
                await _unitOfWork.SaveChangesAsync(transactionToken);
            }, cancellationToken: cancellationToken);

            await _userSecurityStampCache.InvalidateAsync(studentId, cancellationToken);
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
