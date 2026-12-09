using OpenTelemetry.Exporter;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;
using QuizMate.Infrastructure.Settings;

namespace QuizMate.Infrastructure.Tracing;

internal static class TracingServiceCollectionExtensions
{
    private const string NpgsqlActivitySource = "Npgsql";

    /// <summary>Exports HTTP and PostgreSQL spans. Outbound trace context links the AI service spans.</summary>
    public static IServiceCollection AddTracing(this IServiceCollection services, IConfiguration configuration)
    {
        var settings = configuration.GetSection(TracingSettings.SectionName).Get<TracingSettings>() ?? new TracingSettings();
        if (string.IsNullOrWhiteSpace(settings.Url))
        {
            return services;
        }

        var protocol = Enum.Parse<OtlpExportProtocol>(settings.Protocol, ignoreCase: true);
        services.AddOpenTelemetry()
            .ConfigureResource(resource => resource.AddService(settings.ServiceName))
            .WithTracing(tracing => tracing
                .AddAspNetCoreInstrumentation(options => options.Filter = context =>
                    !HttpMethods.IsOptions(context.Request.Method)
                    && !context.Request.Path.StartsWithSegments("/health"))
                .AddHttpClientInstrumentation()
                .AddSource(NpgsqlActivitySource)
                .AddOtlpExporter(options =>
                {
                    options.Endpoint = new Uri(settings.Url);
                    options.Protocol = protocol;
                }));

        return services;
    }
}
