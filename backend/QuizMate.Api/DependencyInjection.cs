using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.SignalR;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using QuizMate.Api.Extensions;
using QuizMate.Api.Infrastructure;
using QuizMate.Application.Abstractions;
using QuizMate.Domain.Entities;
using QuizMate.Infrastructure.Data;
using QuizMate.Infrastructure.Services;

namespace QuizMate.Api;

internal static class DependencyInjection
{
    internal const string FrontendCorsPolicy = "AllowAllOrigins";

    public static IServiceCollection AddQuizMateApi(
        this IServiceCollection services, IConfiguration configuration, IWebHostEnvironment environment)
    {
        services.AddApiAuthentication(configuration, environment);
        services.AddOpenApiDocumentation();

        // Errors are returned as RFC 7807 ProblemDetails (ApiExceptionHandler maps exception types to status codes)
        services.AddProblemDetails(options =>
            options.CustomizeProblemDetails = context =>
                context.ProblemDetails.Extensions["traceId"] = context.HttpContext.TraceIdentifier);
        services.AddExceptionHandler<ApiExceptionHandler>();

        services.AddCors(options =>
        {
            options.AddPolicy(FrontendCorsPolicy, policy =>
            {
                policy
                    .WithOrigins("https://thankful-glacier-086d82100.6.azurestaticapps.net", "http://localhost:3000")
                    .AllowAnyHeader()
                    .AllowAnyMethod()
                    .AllowCredentials()
                    .WithExposedHeaders("Content-Disposition");
            });
        });

        services.AddControllers();

        services.AddHttpContextAccessor();
        services.AddScoped<HubCaller>();
        services.AddScoped<ICurrentUser, HttpCurrentUser>();
        services.AddSignalR(options => options.AddFilter<HubCallerFilter>());
        return services;
    }

    private static void AddOpenApiDocumentation(this IServiceCollection services)
    {
        services.AddEndpointsApiExplorer();
        services.AddSwaggerGen(option =>
        {
            option.SwaggerDoc("v1", new OpenApiInfo { Title = "Demo API", Version = "v1" });
            option.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
            {
                In = ParameterLocation.Header,
                Description = "Please enter a valid token",
                Name = "Authorization",
                Type = SecuritySchemeType.Http,
                BearerFormat = "JWT",
                Scheme = "Bearer"
            });
            option.AddSecurityRequirement(new OpenApiSecurityRequirement
            {
                {
                    new OpenApiSecurityScheme
                    {
                        Reference = new OpenApiReference
                        {
                            Type = ReferenceType.SecurityScheme,
                            Id = "Bearer"
                        }
                    },
                    Array.Empty<string>()
                }
            });
        });
    }

    private static void AddApiAuthentication(
        this IServiceCollection services, IConfiguration configuration, IWebHostEnvironment environment)
    {
        var signingKey = configuration["JWT:SigningKey"]
            ?? throw new InvalidOperationException("JWT:SigningKey is required.");
        var signingKeyBytes = Encoding.UTF8.GetBytes(signingKey);
        // HMAC-SHA512 (used by TokenService) requires a key of at least 64 bytes.
        if (signingKeyBytes.Length < 64)
        {
            throw new InvalidOperationException("JWT:SigningKey must be at least 64 bytes long.");
        }
        // The docker-compose dev key is public; never accept it outside Development.
        if (!environment.IsDevelopment() &&
            signingKey.Contains("local-development-only"))
        {
            throw new InvalidOperationException("The local development JWT:SigningKey must not be used outside Development.");
        }

        services.AddIdentity<AppUser, IdentityRole<int>>(options =>
        {
            options.Password.RequiredLength = 8;
            options.Password.RequireDigit = true;
            options.Password.RequireLowercase = true;
            options.Password.RequireUppercase = true;
            options.Password.RequireNonAlphanumeric = true;
        }).AddEntityFrameworkStores<ApplicationDbContext>();

        services.AddAuthentication(options =>
        {
            options.DefaultAuthenticateScheme =
            options.DefaultChallengeScheme =
            options.DefaultForbidScheme =
            options.DefaultScheme =
            options.DefaultSignInScheme =
            options.DefaultSignOutScheme = JwtBearerDefaults.AuthenticationScheme;
        }).AddJwtBearer(options =>
        {
            options.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidIssuer = configuration["JWT:Issuer"],
                ValidateAudience = true,
                ValidAudience = configuration["JWT:Audience"],
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = new SymmetricSecurityKey(signingKeyBytes)
            };

            // Add event handling for SignalR authentication
            options.Events = new JwtBearerEvents
            {
                OnTokenValidated = context =>
                {
                    var principal = context.Principal;
                    if (principal == null || !principal.HasClaim(TokenService.IdVersionClaim, TokenService.IdVersion) ||
                        !int.TryParse(principal.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var userId) ||
                        userId <= 0)
                    {
                        context.Fail("Sign in again to use this version of QuizMate.");
                    }
                    return Task.CompletedTask;
                },
                OnMessageReceived = context =>
                {
                    var accessToken = context.Request.Query["access_token"];

                    // If the request is for our hub...
                    var path = context.HttpContext.Request.Path;
                    if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments(WebApplicationExtensions.QuizSessionHubPath))
                    {
                        // Read the token out of the query string
                        context.Token = accessToken;
                    }
                    return Task.CompletedTask;
                }
            };
        });
    }
}
