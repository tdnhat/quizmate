using System.Collections.Concurrent;
using System.Text.Json;
using System.Threading.Channels;
using Microsoft.AspNetCore.Http.Connections;
using Microsoft.AspNetCore.SignalR.Client;

namespace QuizMate.IntegrationTests.Infrastructure;

/// <summary>A SignalR client for /hubs/quiz-session that records every server event the frontend listens to.</summary>
public sealed class HubClient : IAsyncDisposable
{
    // Events the server sends, with their argument counts.
    private static readonly Dictionary<string, int> Events = new()
    {
        ["participantJoined"] = 1,
        ["participantLeft"] = 1,
        ["currentQuestion"] = 1,
        ["sessionStateChanged"] = 2,
        ["sessionStarted"] = 0,
        ["questionCompleted"] = 0,
        ["newQuestion"] = 1,
        ["showingResults"] = 0,
        ["quizEnded"] = 1,
        ["answerResult"] = 1,
        ["scoreUpdate"] = 1,
    };

    private readonly ConcurrentDictionary<string, Channel<JsonElement[]>> _received = new();

    private HubClient(HubConnection connection)
    {
        Connection = connection;
        foreach (var (name, argCount) in Events)
        {
            var types = Enumerable.Repeat(typeof(JsonElement), argCount).ToArray();
            connection.On(name, types, args =>
            {
                Channel(name).Writer.TryWrite(args.Select(a => (JsonElement)a!).ToArray());
                return Task.CompletedTask;
            });
        }
    }

    public HubConnection Connection { get; }

    public static async Task<HubClient> ConnectAsync(QuizMateApiFactory api, TestUser? user)
    {
        var connection = new HubConnectionBuilder()
            .WithUrl(new Uri(api.Server.BaseAddress, "hubs/quiz-session"), options =>
            {
                options.HttpMessageHandlerFactory = _ => api.Server.CreateHandler();
                options.Transports = HttpTransportType.LongPolling;
                if (user != null)
                {
                    options.AccessTokenProvider = () => Task.FromResult<string?>(user.Token);
                }
            })
            .Build();

        var client = new HubClient(connection);
        await connection.StartAsync();
        return client;
    }

    public Task InvokeAsync(string method, params object?[] args) => Connection.InvokeCoreAsync(method, args);

    /// <summary>Waits for the next occurrence of <paramref name="eventName"/> and returns its arguments.</summary>
    public async Task<JsonElement[]> NextAsync(string eventName, int timeoutSeconds = 10)
    {
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(timeoutSeconds));
        try
        {
            return await Channel(eventName).Reader.ReadAsync(timeout.Token);
        }
        catch (OperationCanceledException)
        {
            throw new TimeoutException($"No '{eventName}' event within {timeoutSeconds}s");
        }
    }

    private Channel<JsonElement[]> Channel(string name) =>
        _received.GetOrAdd(name, _ => System.Threading.Channels.Channel.CreateUnbounded<JsonElement[]>());

    public async ValueTask DisposeAsync() => await Connection.DisposeAsync();
}
