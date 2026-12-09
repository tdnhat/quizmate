using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions.Caching;
using QuizMate.Application.Interfaces;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Common;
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
        private readonly IRateLimitService _rateLimitService;
        private readonly IUnitOfWork _unitOfWork;

        public AuthCommandService(UserManager<AppUser> userManager
            , SignInManager<AppUser> signInManager
            , ITokenService tokenService
            , IRateLimitService rateLimitService
            , IUnitOfWork unitOfWork)
        {
            _userManager = userManager;
            _signInManager = signInManager;
            _tokenService = tokenService;
            _rateLimitService = rateLimitService;
            _unitOfWork = unitOfWork;
        }

        public async Task<RegisterResponse> RegisterAsync(RegisterRequest request, CancellationToken cancellationToken)
        {
            var user = await _unitOfWork.ExecuteTransactionAsync(async ct =>
            {
                if (await FindByEmailAsync(request.Email, ct) != null)
                {
                    throw new BadRequestException("Email is already registered");
                }

                var account = AppUser.Register(request.Username, request.Email);
                EnsureSucceeded(await _userManager.CreateAsync(account, request.Password));
                ct.ThrowIfCancellationRequested();
                EnsureSucceeded(await _userManager.AddToRoleAsync(account, AppUser.DefaultRole));
                return account;
            }, cancellationToken: cancellationToken);

            return new RegisterResponse
            {
                Username = user.UserName!,
                Email = user.Email!,
                Token = _tokenService.CreateToken(user, [AppUser.DefaultRole]),
            };
        }

        /// <summary>
        /// Signs in by email and password. Failed attempts count per email, known or not; once they reach
        /// <see cref="RateLimitPolicy.LoginFailure"/>'s limit, sign-in answers 429 until the window ends, even with the
        /// right password. A successful sign-in clears the count.
        /// </summary>
        public async Task<UserResponse> LoginAsync(LoginRequest request, CancellationToken cancellationToken)
        {
            var partition = GetLoginPartition(request.Email);
            await _rateLimitService.EnsureNotLimitedAsync(RateLimitPolicy.LoginFailure, partition, cancellationToken);

            var user = await FindByEmailAsync(request.Email, cancellationToken);
            if (user == null || !(await _signInManager.CheckPasswordSignInAsync(user, request.Password, false)).Succeeded)
            {
                await _rateLimitService.HitAsync(RateLimitPolicy.LoginFailure, partition, cancellationToken);
                throw new UnauthorizedException("Invalid credentials");
            }

            await _rateLimitService.ResetAsync(RateLimitPolicy.LoginFailure, partition, cancellationToken);
            return await ToUserResponseAsync(user, cancellationToken);
        }

        /// <summary>The normalized email, hashed so the cache key carries no address.</summary>
        private static string GetLoginPartition(string email) =>
            Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(email.Trim().ToUpperInvariant())));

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
