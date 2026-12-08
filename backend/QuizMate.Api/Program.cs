using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using QuizMate.Infrastructure.Data;
using QuizMate.Api.Hubs;
using QuizMate.Api.Infrastructure;
using QuizMate.Application;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Interfaces;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Repositories;
using QuizMate.Infrastructure.Repositories;
using QuizMate.Infrastructure.Services;
using QuizMate.Infrastructure.Settings;

var builder = WebApplication.CreateBuilder(args);

// Secrets are never stored in appsettings.json. Provide them as environment variables
// (docker-compose.yml for local development, App Service settings in production),
// e.g. ConnectionStrings__DefaultConnection, JWT__SigningKey, Cloudinary__ApiKey, Cloudinary__ApiSecret.

// Image storage: "Cloudinary" (default) or "S3" (any S3-compatible store; MinIO in docker-compose)
var useS3ImageStorage = string.Equals(
    builder.Configuration["ImageStorage:Provider"], "S3", StringComparison.OrdinalIgnoreCase);

var requiredSettings = new List<string> { "ConnectionStrings:DefaultConnection", "JWT:SigningKey" };
requiredSettings.AddRange(useS3ImageStorage
    ? S3ImageStorageService.RequiredSettings
    : new[] { "Cloudinary:ApiKey", "Cloudinary:ApiSecret" });
var missingSettings = requiredSettings
    .Where(key => string.IsNullOrWhiteSpace(builder.Configuration[key]))
    .ToList();
if (missingSettings.Count > 0)
{
    throw new InvalidOperationException(
        $"Missing required configuration: {string.Join(", ", missingSettings)}. " +
        "Set them as environment variables (use '__' instead of ':'), e.g. JWT__SigningKey.");
}
// HMAC-SHA512 (used by TokenService) requires a key of at least 64 bytes.
if (System.Text.Encoding.UTF8.GetByteCount(builder.Configuration["JWT:SigningKey"]!) < 64)
{
    throw new InvalidOperationException("JWT:SigningKey must be at least 64 bytes long.");
}
// The docker-compose dev key is public; never accept it outside Development.
if (!builder.Environment.IsDevelopment() &&
    builder.Configuration["JWT:SigningKey"]!.Contains("local-development-only"))
{
    throw new InvalidOperationException("The local development JWT:SigningKey must not be used outside Development.");
}

// Add services to the container.
// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddSwaggerGen(option =>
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
                    Type=ReferenceType.SecurityScheme,
                    Id="Bearer"
                }
            },
            new string[]{}
        }
    });
});

// Errors are returned as RFC 7807 ProblemDetails (ApiExceptionHandler maps exception types to status codes)
builder.Services.AddProblemDetails(options =>
    options.CustomizeProblemDetails = context =>
        context.ProblemDetails.Extensions["traceId"] = context.HttpContext.TraceIdentifier);
builder.Services.AddExceptionHandler<ApiExceptionHandler>();

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAllOrigins", builder =>
    {
        builder
            .WithOrigins("https://thankful-glacier-086d82100.6.azurestaticapps.net", "http://localhost:3000")
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials()
            .WithExposedHeaders("Content-Disposition");
    });
});

builder.Services.AddControllers().AddNewtonsoftJson(options =>
{
    options.SerializerSettings.ReferenceLoopHandling = Newtonsoft.Json.ReferenceLoopHandling.Ignore;
});

// Add database connection
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

// Set PostgreSQL date/time behavior
AppContext.SetSwitch("Npgsql.EnableLegacyTimestampBehavior", true);
AppContext.SetSwitch("Npgsql.DisableDateTimeInfinityConversions", true);

builder.Services.AddIdentity<AppUser, IdentityRole<int>>(options =>
{
    options.Password.RequiredLength = 8;
    options.Password.RequireDigit = true;
    options.Password.RequireLowercase = true;
    options.Password.RequireUppercase = true;
    options.Password.RequireNonAlphanumeric = true;

}).AddEntityFrameworkStores<ApplicationDbContext>();

builder.Services.AddAuthentication(options =>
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
        ValidIssuer = builder.Configuration["JWT:Issuer"],
        ValidateAudience = true,
        ValidAudience = builder.Configuration["JWT:Audience"],
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(
            System.Text.Encoding.UTF8.GetBytes(builder.Configuration["JWT:SigningKey"])
        )
    };

    // Add event handling for SignalR authentication
    options.Events = new JwtBearerEvents
    {
        OnTokenValidated = context =>
        {
            if (context.Principal?.HasClaim(TokenService.IdVersionClaim, TokenService.IdVersion) != true ||
                !int.TryParse(context.Principal.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value, out var userId) ||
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
            if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments("/hubs/quiz-session"))
            {
                // Read the token out of the query string
                context.Token = accessToken;
            }
            return Task.CompletedTask;
        }
    };
});

builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddApplication();
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<HubCaller>();
builder.Services.AddScoped<ICurrentUser, HttpCurrentUser>();


builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();
builder.Services.AddScoped<ITokenService, TokenService>();
if (useS3ImageStorage)
{
    builder.Services.AddSingleton<S3ImageStorageService>();
    builder.Services.AddSingleton<ICloudinaryService>(sp => sp.GetRequiredService<S3ImageStorageService>());
}
else
{
    builder.Services.AddScoped<ICloudinaryService, CloudinaryService>();
}
builder.Services.AddSignalR(options => options.AddFilter<HubCallerFilter>());

// Register service settings for AI quiz generation
builder.Services.Configure<QuizAiServiceSettings>(builder.Configuration.GetSection("QuizAiService"));

// Register the AI service as a typed HTTP client
builder.Services.AddHttpClient<IQuizAiService, QuizAiService>();

// Add repositories
builder.Services.AddScoped<IQuizRepository, QuizRepository>();
builder.Services.AddScoped<ISavedQuizRepository, SavedQuizRepository>();

var app = builder.Build();

// Production applies migrations from CI with an EF migrations bundle and sets
// Database__MigrateOnStartup=false. Local stacks and tests migrate on startup (the default).
if (app.Configuration.GetValue("Database:MigrateOnStartup", true))
{
    using var scope = app.Services.CreateScope();
    scope.ServiceProvider.GetRequiredService<ApplicationDbContext>().Database.Migrate();
}

// Local MinIO: create the bucket and make images publicly readable on startup
if (useS3ImageStorage && app.Configuration.GetValue<bool>("S3:CreateBucket"))
{
    await app.Services.GetRequiredService<S3ImageStorageService>().EnsureBucketAsync();
}

// Configure the HTTP request pipeline.
app.UseExceptionHandler();
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}
else
{
    app.UseHsts(); // Enable HTTP Strict Transport Security
}

app.Use(async (context, next) =>
{
    context.Response.Headers.Add("X-Content-Type-Options", "nosniff");
    context.Response.Headers.Add("X-Frame-Options", "DENY");
    context.Response.Headers.Add("X-XSS-Protection", "1; mode=block");
    await next();
});

app.UseHttpsRedirection();

// Make sure CORS is applied before routing
app.UseCors("AllowAllOrigins");

app.UseRouting();

app.MapHub<QuizSessionHub>("/hubs/quiz-session");

app.UseAuthentication();
app.UseAuthorization();

var revision = app.Configuration["QUIZMATE_REVISION"] ?? "local";
app.MapGet("/health/ready", async Task<IResult> (HttpContext context, ApplicationDbContext dbContext, CancellationToken cancellationToken) =>
{
    context.Response.Headers.CacheControl = "no-store";
    if (!await dbContext.Database.CanConnectAsync(cancellationToken))
    {
        return Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
    }

    return Results.Ok(new { revision });
}).AllowAnonymous();

app.MapControllers();

app.Run();

// Exposes the entry point to WebApplicationFactory<Program> in QuizMate.IntegrationTests.
public partial class Program { }
