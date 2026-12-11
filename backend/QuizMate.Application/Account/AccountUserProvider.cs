using System.Globalization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Interfaces;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Account
{
    internal sealed class AccountUserProvider : IAccountUserProvider
    {
        private readonly UserManager<AppUser> _userManager;
        private readonly ITokenService _tokenService;
        private readonly ICurrentUser _currentUser;

        public AccountUserProvider(UserManager<AppUser> userManager
            , ITokenService tokenService
            , ICurrentUser currentUser)
        {
            _userManager = userManager;
            _tokenService = tokenService;
            _currentUser = currentUser;
        }

        public async Task<AppUser> GetCurrentAsync(CancellationToken cancellationToken)
        {
            cancellationToken.ThrowIfCancellationRequested();
            return await _userManager.FindByIdAsync(_currentUser.Id.ToString(CultureInfo.InvariantCulture))
                ?? throw new UnauthorizedException("The user no longer exists.");
        }

        public async Task<UserResponse> ToUserResponseAsync(AppUser user, CancellationToken cancellationToken)
        {
            var roles = await _userManager.GetRolesAsync(user);
            var token = _tokenService.CreateToken(user, roles);
            return await _userManager.Users
                .Where(candidate => candidate.Id == user.Id)
                .Select(UserResponse.GetSelection(token, roles.ResolvePrimaryRole(), roles))
                .SingleAsync(cancellationToken);
        }
    }
}
