using QuizMate.Api;
using QuizMate.Api.Extensions;
using QuizMate.Application;
using QuizMate.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddApplication();
builder.Services.AddQuizMateApi(builder.Configuration, builder.Environment);

var app = builder.Build();

await app.Services.InitializeInfrastructureAsync(app.Configuration);
app.UseQuizMateApi();

app.Run();

// Exposes the entry point to WebApplicationFactory<Program> in QuizMate.IntegrationTests.
public partial class Program { }
