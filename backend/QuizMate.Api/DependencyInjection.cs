using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Cors.Infrastructure;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using Microsoft.Net.Http.Headers;
using Microsoft.OpenApi.Models;
using QuizMate.Api.Extensions;
using QuizMate.Api.Infrastructure;
using QuizMate.Api.Infrastructure.Realtime;
using QuizMate.Api.Settings;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Caching;
using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Domain.Account.Entities;
using QuizMate.Infrastructure.Caching;
using QuizMate.Infrastructure.Data;
using QuizMate.Infrastructure.Services;
using QuizMate.Infrastructure.Settings;

namespace QuizMate.Api;

internal static class DependencyInjection
{
    internal const string FrontendCorsPolicy = "Frontend";
    private const string SignalRAccessTokenQueryParameter = "access_token";

    public static IServiceCollection AddQuizMateApi(
        this IServiceCollection services, IConfiguration configuration)
    {
        services.AddApiAuthentication();
        services.AddOpenApiDocumentation();

        services.AddProblemDetails(options =>
            options.CustomizeProblemDetails = context =>
                context.ProblemDetails.Extensions["traceId"] = context.HttpContext.TraceIdentifier);
        services.AddExceptionHandler<ApiExceptionHandler>();

        services.Configure<CorsSettings>(configuration.GetSection(CorsSettings.SectionName));
        services.AddCors();
        services.AddOptions<CorsOptions>()
            .Configure<IOptions<CorsSettings>>((options, cors) =>
            {
                options.AddPolicy(FrontendCorsPolicy, policy => policy
                    .WithOrigins(cors.Value.AllowedOrigins)
                    .AllowAnyHeader()
                    .AllowAnyMethod()
                    .AllowCredentials()
                    .WithExposedHeaders(HeaderNames.ContentDisposition));
            });

        services.AddControllers();

        // Keep loopback defaults and accept forwarded client addresses only from configured proxies.
        services.Configure<ForwardedHeadersOptions>(options =>
        {
            options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
            options.ForwardLimit = 1;
            foreach (var address in configuration.GetSection("ForwardedHeaders:KnownProxies").Get<string[]>() ?? [])
            {
                options.KnownProxies.Add(System.Net.IPAddress.Parse(address));
            }
        });

        services.AddHttpContextAccessor();
        services.AddScoped<HubCaller>();
        services.AddScoped<ICurrentUser, HttpCurrentUser>();
        services.AddSignalR(options => options.AddFilter<HubCallerFilter>())
            .AddRedisBackplane();
        services.AddScoped<IWebSocketService, WebSocketService>();
        return services;
    }

    private static void AddOpenApiDocumentation(this IServiceCollection services)
    {
        services.AddEndpointsApiExplorer();
        services.AddSwaggerGen(option =>
        {
            option.SwaggerDoc("v1", new OpenApiInfo { Title = "Demo API", Version = "v1" });
            option.AddSecurityDefinition(JwtBearerDefaults.AuthenticationScheme, new OpenApiSecurityScheme
            {
                In = ParameterLocation.Header,
                Description = "Please enter a valid token",
                Name = HeaderNames.Authorization,
                Type = SecuritySchemeType.Http,
                BearerFormat = "JWT",
                Scheme = JwtBearerDefaults.AuthenticationScheme
            });
            option.AddSecurityRequirement(new OpenApiSecurityRequirement
            {
                {
                    new OpenApiSecurityScheme
                    {
                        Reference = new OpenApiReference
                        {
                            Type = ReferenceType.SecurityScheme,
                            Id = JwtBearerDefaults.AuthenticationScheme
                        }
                    },
                    Array.Empty<string>()
                }
            });
        });
    }

    private static void AddApiAuthentication(this IServiceCollection services)
    {
        services.AddIdentity<AppUser, IdentityRole<int>>(options =>
        {
            options.Password.RequiredLength = 8;
            options.Password.RequireDigit = true;
            options.Password.RequireLowercase = true;
            options.Password.RequireUppercase = true;
            options.Password.RequireNonAlphanumeric = true;
        })
            .AddEntityFrameworkStores<ApplicationDbContext>()
            // Parents reset a managed child's password through a password reset token.
            .AddDefaultTokenProviders();

        services.AddAuthentication(options =>
        {
            options.DefaultAuthenticateScheme =
            options.DefaultChallengeScheme =
            options.DefaultForbidScheme =
            options.DefaultScheme =
            options.DefaultSignInScheme =
            options.DefaultSignOutScheme = JwtBearerDefaults.AuthenticationScheme;
        })
        .AddJwtBearer()
        .AddJwtBearer(AuthPolicies.GuestSessionScheme);

        services.AddAuthorizationBuilder()
            .AddPolicy(AuthPolicies.UserOrGuestSession, policy => policy
                .AddAuthenticationSchemes(JwtBearerDefaults.AuthenticationScheme, AuthPolicies.GuestSessionScheme)
                .RequireAuthenticatedUser());

        services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
            .Configure<IOptions<JwtSettings>>((options, jwtOptions) =>
            {
                var jwt = jwtOptions.Value;
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = jwt.Issuer,
                    ValidateAudience = true,
                    ValidAudience = jwt.Audience,
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.SigningKey!))
                };

                options.Events = new JwtBearerEvents
                {
                    OnTokenValidated = async context =>
                    {
                        var principal = context.Principal;
                        if (principal == null
                            || !principal.HasClaim(TokenService.IdVersionClaim, TokenService.IdVersion)
                            || !principal.TryGetUserId(out var userId))
                        {
                            context.Fail("Sign in again to use this version of QuizMate.");
                            return;
                        }

                        // Tokens issued before a password change (or any other security stamp rotation) are revoked.
                        var stamps = context.HttpContext.RequestServices.GetRequiredService<IUserSecurityStampCache>();
                        var tokenStamp = principal.FindFirst(TokenService.SecurityStampClaim)?.Value;
                        if (!await stamps.IsCurrentAsync(userId, tokenStamp, context.HttpContext.RequestAborted))
                        {
                            context.Fail("Your session has ended. Sign in again.");
                        }
                    },
                    OnMessageReceived = ExtractSignalRAccessToken
                };
            });

        services.AddOptions<JwtBearerOptions>(AuthPolicies.GuestSessionScheme)
            .Configure<IOptions<JwtSettings>>((options, jwtOptions) =>
            {
                var jwt = jwtOptions.Value;
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = jwt.Issuer,
                    ValidateAudience = true,
                    ValidAudience = jwt.Audience,
                    ValidateIssuerSigningKey = true,
                    ValidateLifetime = true,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.SigningKey!))
                };

                options.Events = new JwtBearerEvents
                {
                    OnTokenValidated = context =>
                    {
                        var principal = context.Principal;
                        if (principal == null
                            || !principal.IsGuestSession()
                            || !principal.TryGetGuestId(out _)
                            || !principal.TryGetGuestSessionId(out _)
                            || string.IsNullOrWhiteSpace(principal.GetUsername()))
                        {
                            context.Fail("Invalid guest session token.");
                        }
                        return Task.CompletedTask;
                    },
                    OnMessageReceived = ExtractSignalRAccessToken
                };
            });
    }

    private static Task ExtractSignalRAccessToken(MessageReceivedContext context)
    {
        var accessToken = context.Request.Query[SignalRAccessTokenQueryParameter];

        // Accept query-string tokens only on the SignalR endpoint.
        var path = context.HttpContext.Request.Path;
        if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments(WebApplicationExtensions.WebSocketHubPath))
        {
            context.Token = accessToken;
        }
        return Task.CompletedTask;
    }
}
