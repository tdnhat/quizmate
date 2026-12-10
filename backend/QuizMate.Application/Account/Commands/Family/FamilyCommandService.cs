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
        private readonly IParentStudentLinkRepository _linkRepository;
        private readonly IStudentProfileRepository _studentProfileRepository;
        private readonly ICurriculumRepository _curriculumRepository;
        private readonly IGradeRepository _gradeRepository;
        private readonly IUserSecurityStampCache _securityStamps;
        private readonly ICurrentUser _currentUser;
        private readonly IUnitOfWork _unitOfWork;
        private readonly TimeProvider _timeProvider;

        public FamilyCommandService(UserManager<AppUser> userManager
            , IParentStudentLinkRepository linkRepository
            , IStudentProfileRepository studentProfileRepository
            , ICurriculumRepository curriculumRepository
            , IGradeRepository gradeRepository
            , IUserSecurityStampCache securityStamps
            , ICurrentUser currentUser
            , IUnitOfWork unitOfWork
            , TimeProvider timeProvider)
        {
            _userManager = userManager;
            _linkRepository = linkRepository;
            _studentProfileRepository = studentProfileRepository;
            _curriculumRepository = curriculumRepository;
            _gradeRepository = gradeRepository;
            _securityStamps = securityStamps;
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

            _linkRepository.Add(link);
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

            var link = await _linkRepository.FindPendingByInviteCodeAsync(request.InviteCode, cancellationToken)
                ?? throw new NotFoundException("Invite code not found or already used.");

            if (await _linkRepository.HasActiveLinkAsync(link.ParentId, _currentUser.Id, cancellationToken))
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

            if (request.CurriculumId.HasValue
                && !await _curriculumRepository.AnyAsync(curriculum => curriculum.Id == request.CurriculumId.Value, cancellationToken))
            {
                throw new NotFoundException("Curriculum not found.");
            }

            if (request.GradeId.HasValue
                && !await _gradeRepository.AnyAsync(grade => grade.Id == request.GradeId.Value, cancellationToken))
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
                _studentProfileRepository.Add(studentProfile);

                var childLink = ParentStudentLink.CreateManagedChildLink(parentId, childUser.Id, now);
                _linkRepository.Add(childLink);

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
            await _securityStamps.InvalidateAsync(child.Id, cancellationToken);
        }

        public async Task UpgradeManagedChildAsync(int studentId
            , UpgradeManagedChildRequest request
            , CancellationToken cancellationToken)
        {
            EnsureParentRole();
            var child = await LoadManagedChildAsync(studentId, cancellationToken);

            cancellationToken.ThrowIfCancellationRequested();
            if (await _userManager.FindByEmailAsync(request.Email.Trim()) is { } existing && existing.Id != child.Id)
            {
                throw AccountConflictException.DuplicateEmail();
            }

            child.UpgradeManagedChild(request.Email);
            (await _userManager.UpdateAsync(child)).EnsureSucceeded();
        }

        public async Task RevokeLinkAsync(int linkId, CancellationToken cancellationToken)
        {
            var link = await _linkRepository.FindByIdAsync(linkId, cancellationToken)
                ?? throw new NotFoundException("Parent-student link not found.");

            link.Revoke(_currentUser.Id, _currentUser.IsAdmin);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        private async Task<AppUser> LoadManagedChildAsync(int studentId, CancellationToken cancellationToken)
        {
            var link = await _linkRepository.FindActiveManagedChildLinkAsync(_currentUser.Id, studentId, cancellationToken)
                ?? throw new NotFoundException("Managed child account not found.");

            cancellationToken.ThrowIfCancellationRequested();
            var child = await _userManager.FindByIdAsync(link.StudentId!.Value.ToString(CultureInfo.InvariantCulture))
                ?? throw new NotFoundException("Managed child account not found.");

            if (!child.IsManagedChild)
            {
                throw new BadRequestException("This child account has already been upgraded to an independent account.");
            }

            return child;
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
