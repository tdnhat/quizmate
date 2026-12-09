using System.Globalization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Interfaces;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Constants;

namespace QuizMate.Application.Account.Queries.Profile
{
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

        /// <summary>The profile’s role field uses the user’s first role.</summary>
        public async Task<UserResponse> GetCurrentAsync(CancellationToken cancellationToken)
        {
            cancellationToken.ThrowIfCancellationRequested();
            var user = await _userManager.FindByIdAsync(_currentUser.Id.ToString(CultureInfo.InvariantCulture))
                ?? throw new UnauthorizedException("The user no longer exists.");

            var roles = await _userManager.GetRolesAsync(user);
            var token = _tokenService.CreateToken(user, roles);
            return await _userManager.Users
                .Where(candidate => candidate.Id == user.Id)
                .Select(UserResponse.GetSelection(token, roles.FirstOrDefault() ?? RoleNames.User))
                .SingleAsync(cancellationToken);
        }
    }
}
