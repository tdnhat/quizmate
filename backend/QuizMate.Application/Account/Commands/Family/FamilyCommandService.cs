using QuizMate.Application.Abstractions.Realtime;
using static QuizMate.Domain.Enums.WebSocketEnum;
using System.Security.Cryptography;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Caching;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Account.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Constants;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Account.Commands.Family
{
    internal sealed class FamilyCommandService : IFamilyCommandService
    {
        private const string InviteAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        private static readonly TimeSpan InviteLifetime = TimeSpan.FromHours(24);

        private readonly IParentStudentLinkRepository _parentStudentLinkRepo;
        private readonly IRateLimitService _rateLimitService;
        private readonly ICurrentUser _currentUser;
        private readonly IAccountRealtimePusher _accountRealtimePusher;
        private readonly IUnitOfWork _unitOfWork;
        private readonly TimeProvider _timeProvider;

        public FamilyCommandService(IParentStudentLinkRepository parentStudentLinkRepo
            , IRateLimitService rateLimitService
            , ICurrentUser currentUser
            , IAccountRealtimePusher accountRealtimePusher
            , IUnitOfWork unitOfWork
            , TimeProvider timeProvider)
        {
            _parentStudentLinkRepo = parentStudentLinkRepo;
            _rateLimitService = rateLimitService;
            _currentUser = currentUser;
            _accountRealtimePusher = accountRealtimePusher;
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
            // Invite codes are short, so attempts are limited per student to stop guessing.
            await _rateLimitService.HitAsync(RateLimitPolicy.CodeRedemption, _currentUser.Id.ToString(), cancellationToken);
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

        public async Task RevokeLinkAsync(int linkId, CancellationToken cancellationToken)
        {
            var link = await _parentStudentLinkRepo.FindByIdAsync(linkId, cancellationToken)
                ?? throw new NotFoundException("Parent-student link not found.");

            link.Revoke(_currentUser.Id, _currentUser.IsAdmin);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _accountRealtimePusher.NotifyAsync(link.StudentId is int studentId
                ? [link.ParentId, studentId] : [link.ParentId], MessageContentType.AccessChanged);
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
