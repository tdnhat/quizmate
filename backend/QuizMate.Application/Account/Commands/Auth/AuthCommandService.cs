using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Identity;
using QuizMate.Application.Abstractions.Caching;
using QuizMate.Application.Account;
using QuizMate.Application.Interfaces;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Account.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Constants;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Account.Commands.Auth
{
    internal sealed class AuthCommandService : IAuthCommandService
    {
        private readonly UserManager<AppUser> _userManager;
        private readonly SignInManager<AppUser> _signInManager;
        private readonly ITokenService _tokenService;
        private readonly IAccountUserProvider _accountUserProvider;
        private readonly IRateLimitService _rateLimitService;
        private readonly IStudentProfileRepository studentProfileRepo;
        private readonly ITeacherProfileRepository teacherProfileRepo;
        private readonly IUnitOfWork _unitOfWork;

        public AuthCommandService(UserManager<AppUser> userManager
            , SignInManager<AppUser> signInManager
            , ITokenService tokenService
            , IAccountUserProvider accountUserProvider
            , IRateLimitService rateLimitService
            , IStudentProfileRepository studentProfileRepo
            , ITeacherProfileRepository teacherProfileRepo
            , IUnitOfWork unitOfWork)
        {
            _userManager = userManager;
            _signInManager = signInManager;
            _tokenService = tokenService;
            _accountUserProvider = accountUserProvider;
            _rateLimitService = rateLimitService;
            _studentProfileRepo = studentProfileRepo;
            _teacherProfileRepo = teacherProfileRepo;
            _unitOfWork = unitOfWork;
        }

        public async Task<RegisterResponse> RegisterAsync(RegisterRequest request, CancellationToken cancellationToken)
        {
            var personas = ResolveRegistrationPersonas(request);
            var defaultPersona = ResolveDefaultPersona(request.DefaultPersona, personas);

            var assignedRoles = new List<string> { RoleNames.User };
            foreach (var persona in personas)
            {
                assignedRoles.Add(persona.ToString());
            }

            var user = await _unitOfWork.ExecuteTransactionAsync(async ct =>
            {
                if (await FindByEmailAsync(request.Email, ct) != null)
                {
                    throw AccountConflictException.DuplicateEmail();
                }

                var account = AppUser.Register(request.Username, request.Email, defaultPersona, request.PreferredLocale);
                (await _userManager.CreateAsync(account, request.Password)).EnsureSucceeded();
                ct.ThrowIfCancellationRequested();
                (await _userManager.AddToRolesAsync(account, assignedRoles)).EnsureSucceeded();

                if (personas.Contains(PersonaType.Student))
                {
                    var studentProfile = StudentProfile.Create(account.Id
                        , request.StudentProfile?.EducationStage
                        , request.StudentProfile?.CurriculumId
                        , request.StudentProfile?.GradeId
                        , request.StudentProfile?.LearningGoal);
                    _studentProfileRepo.Add(studentProfile);
                }

                if (personas.Contains(PersonaType.Teacher))
                {
                    var teacherProfile = TeacherProfile.Create(account.Id
                        , request.TeacherProfile?.Bio
                        , request.TeacherProfile?.Specialization
                        , request.TeacherProfile?.OrganizationName);
                    _teacherProfileRepo.Add(teacherProfile);
                }

                await _unitOfWork.SaveChangesAsync(ct);
                return account;
            }, cancellationToken: cancellationToken);

            return new RegisterResponse
            {
                Username = user.UserName!,
                Email = user.Email!,
                Token = _tokenService.CreateToken(user, assignedRoles),
            };
        }

        /// <summary>Failed sign-ins count for known and unknown identifiers. A successful sign-in resets the counter.</summary>
        public async Task<UserResponse> LoginAsync(LoginRequest request, CancellationToken cancellationToken)
        {
            var identifier = !string.IsNullOrWhiteSpace(request.Identifier)
                ? request.Identifier.Trim()
                : request.Email?.Trim() ?? string.Empty;
            if (string.IsNullOrWhiteSpace(identifier))
            {
                throw new BadRequestException("An email or username is required.");
            }

            var partition = GetLoginPartition(identifier);
            await _rateLimitService.EnsureNotLimitedAsync(RateLimitPolicy.LoginFailure, partition, cancellationToken);

            var user = await FindByIdentifierAsync(identifier, cancellationToken);
            if (user == null || !(await _signInManager.CheckPasswordSignInAsync(user, request.Password, false)).Succeeded)
            {
                await _rateLimitService.HitAsync(RateLimitPolicy.LoginFailure, partition, cancellationToken);
                throw new UnauthorizedException("Invalid credentials");
            }

            await _rateLimitService.ResetAsync(RateLimitPolicy.LoginFailure, partition, cancellationToken);
            return await _accountUserProvider.ToUserResponseAsync(user, cancellationToken);
        }

        private static List<PersonaType> ResolveRegistrationPersonas(RegisterRequest request)
        {
            if (request.Personas == null || request.Personas.Count == 0)
            {
                return [PersonaType.Student];
            }

            var distinct = request.Personas.Distinct().ToList();
            foreach (var persona in distinct)
            {
                if (!Enum.IsDefined(persona) || persona == PersonaType.Admin)
                {
                    throw new BadRequestException($"Persona '{persona}' cannot be self-assigned during registration.");
                }
            }

            return distinct;
        }

        private static PersonaType ResolveDefaultPersona(PersonaType? requested, List<PersonaType> personas)
        {
            if (!requested.HasValue)
            {
                return personas[0];
            }

            if (!personas.Contains(requested.Value))
            {
                throw new BadRequestException("Default persona must be one of the selected personas.");
            }

            return requested.Value;
        }

        private async Task<AppUser?> FindByIdentifierAsync(string identifier, CancellationToken cancellationToken)
        {
            cancellationToken.ThrowIfCancellationRequested();
            if (identifier.Contains('@', StringComparison.Ordinal))
            {
                return await _userManager.FindByEmailAsync(identifier)
                    ?? await _userManager.FindByNameAsync(identifier);
            }

            return await _userManager.FindByNameAsync(identifier)
                ?? await _userManager.FindByEmailAsync(identifier);
        }

        /// <summary>The normalized identifier, hashed so the cache key carries no address or username.</summary>
        private static string GetLoginPartition(string identifier) =>
            Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(identifier.Trim().ToUpperInvariant())));

        private Task<AppUser?> FindByEmailAsync(string email, CancellationToken cancellationToken)
        {
            cancellationToken.ThrowIfCancellationRequested();
            return _userManager.FindByEmailAsync(email);
        }
    }
}
