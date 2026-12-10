using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions.Caching;
using QuizMate.Application.Account;
using QuizMate.Application.Interfaces;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Common;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Constants;

namespace QuizMate.Application.Account.Commands.Auth
{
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
                    throw AccountConflictException.DuplicateEmail();
                }

                var account = AppUser.Register(request.Username, request.Email);
                (await _userManager.CreateAsync(account, request.Password)).EnsureSucceeded();
                ct.ThrowIfCancellationRequested();
                (await _userManager.AddToRoleAsync(account, RoleNames.User)).EnsureSucceeded();
                return account;
            }, cancellationToken: cancellationToken);

            return new RegisterResponse
            {
                Username = user.UserName!,
                Email = user.Email!,
                Token = _tokenService.CreateToken(user, [RoleNames.User]),
            };
        }

        /// <summary>Failed sign-ins count for known and unknown addresses. A successful sign-in resets the counter.</summary>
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

        /// <summary>The profile’s role field prefers Admin when assigned alongside User.</summary>
        private async Task<UserResponse> ToUserResponseAsync(AppUser user, CancellationToken cancellationToken)
        {
            var roles = await _userManager.GetRolesAsync(user);
            var token = _tokenService.CreateToken(user, roles);
            return await _userManager.Users
                .Where(candidate => candidate.Id == user.Id)
                .Select(UserResponse.GetSelection(token, roles.ResolvePrimaryRole()))
                .SingleAsync(cancellationToken);
        }

        private Task<AppUser?> FindByEmailAsync(string email, CancellationToken cancellationToken)
        {
            cancellationToken.ThrowIfCancellationRequested();
            return _userManager.FindByEmailAsync(email);
        }
    }
}
