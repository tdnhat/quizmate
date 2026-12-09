using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Interfaces;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Account.Commands.Auth
{
    /// <summary>
    /// Registration and sign-in on top of ASP.NET Core Identity. <see cref="UserManager{TUser}"/> takes no
    /// cancellation token, so <see cref="FindByEmailAsync"/> checks it before each lookup.
    /// </summary>
    internal sealed class AuthCommandService : IAuthCommandService
    {
        private readonly UserManager<AppUser> _userManager;
        private readonly SignInManager<AppUser> _signInManager;
        private readonly ITokenService _tokenService;

        public AuthCommandService(UserManager<AppUser> userManager
            , SignInManager<AppUser> signInManager
            , ITokenService tokenService)
        {
            _userManager = userManager;
            _signInManager = signInManager;
            _tokenService = tokenService;
        }

        public async Task<RegisterResponse> RegisterAsync(RegisterRequest request, CancellationToken cancellationToken)
        {
            if (await FindByEmailAsync(request.Email, cancellationToken) != null)
            {
                throw new BadRequestException("Email is already registered");
            }

            var user = AppUser.Register(request.Username, request.Email);
            EnsureSucceeded(await _userManager.CreateAsync(user, request.Password));
            EnsureSucceeded(await _userManager.AddToRoleAsync(user, AppUser.DefaultRole));

            return new RegisterResponse
            {
                Username = user.UserName!,
                Email = user.Email!,
                Token = _tokenService.CreateToken(user, [AppUser.DefaultRole]),
            };
        }

        public async Task<UserResponse> LoginAsync(LoginRequest request, CancellationToken cancellationToken)
        {
            var user = await FindByEmailAsync(request.Email, cancellationToken);
            if (user == null || !(await _signInManager.CheckPasswordSignInAsync(user, request.Password, false)).Succeeded)
            {
                throw new UnauthorizedException("Invalid credentials");
            }

            return await ToUserResponseAsync(user, cancellationToken);
        }

        /// <summary>The user's saved profile with a fresh token. The role is the user's first role.</summary>
        private async Task<UserResponse> ToUserResponseAsync(AppUser user, CancellationToken cancellationToken)
        {
            var roles = await _userManager.GetRolesAsync(user);
            var token = _tokenService.CreateToken(user, roles);
            return await _userManager.Users
                .Where(candidate => candidate.Id == user.Id)
                .Select(UserResponse.GetSelection(token, roles.FirstOrDefault() ?? AppUser.DefaultRole))
                .SingleAsync(cancellationToken);
        }

        private Task<AppUser?> FindByEmailAsync(string email, CancellationToken cancellationToken)
        {
            cancellationToken.ThrowIfCancellationRequested();
            return _userManager.FindByEmailAsync(email);
        }

        private static void EnsureSucceeded(IdentityResult result)
        {
            if (!result.Succeeded)
            {
                throw new BadRequestException(string.Join(" ", result.Errors.Select(e => e.Description)));
            }
        }
    }
}
