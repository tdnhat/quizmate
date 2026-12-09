using System.Globalization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Interfaces;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Account.Queries.Profile
{
    /// <summary>The current user's profile. <see cref="UserManager{TUser}"/> takes no cancellation token.</summary>
    internal sealed class ProfileQueryService : IProfileQueryService
    {
        private readonly UserManager<AppUser> _userManager;
        private readonly ITokenService _tokenService;
        private readonly ICurrentUser _currentUser;

        public ProfileQueryService(UserManager<AppUser> userManager
            , ITokenService tokenService
            , ICurrentUser currentUser)
        {
            _userManager = userManager;
            _tokenService = tokenService;
            _currentUser = currentUser;
        }

        /// <summary>The profile with a fresh token. The role is the user's first role.</summary>
        public async Task<UserResponse> GetCurrentAsync(CancellationToken cancellationToken)
        {
            cancellationToken.ThrowIfCancellationRequested();
            var user = await _userManager.FindByIdAsync(_currentUser.Id.ToString(CultureInfo.InvariantCulture))
                ?? throw new UnauthorizedException("The user no longer exists.");

            var roles = await _userManager.GetRolesAsync(user);
            var token = _tokenService.CreateToken(user, roles);
            return await _userManager.Users
                .Where(candidate => candidate.Id == user.Id)
                .Select(UserResponse.GetSelection(token, roles.FirstOrDefault() ?? AppUser.DefaultRole))
                .SingleAsync(cancellationToken);
        }
    }
}
