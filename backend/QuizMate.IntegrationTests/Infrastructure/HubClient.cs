using System.Collections.Concurrent;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Threading.Channels;
using Microsoft.AspNetCore.Http.Connections;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.SignalR.Client;
using QuizMate.Domain.Enums;

namespace QuizMate.IntegrationTests.Infrastructure;

/// <summary>
/// A realtime client the way the frontend uses it: a connection to /hubs/websocket that records every message
/// by its content type, and an HTTP client that sends the connection's id in the Ws-Connection-Id header.
/// </summary>
public sealed class HubClient : IAsyncDisposable
{
    private const string ReceiveMessageMethod = "ReceiveMessage";
    private const string WsConnectionIdHeader = "Ws-Connection-Id";

    private readonly ConcurrentDictionary<WebSocketEnum.MessageContentType, Channel<JsonElement>> _received = new();

    private HubClient(HubConnection connection, HttpClient http)
    {
        Connection = connection;
        Http = http;
        connection.On<JsonElement>(ReceiveMessageMethod, message =>
        {
            var data = message.GetProperty("data");
            var type = (WebSocketEnum.MessageContentType)data.GetProperty("messageContentType").GetInt32();
            Channel(type).Writer.TryWrite(message);
            return Task.CompletedTask;
        });
    }

    public HubConnection Connection { get; }

    /// <summary>The user's HTTP client, carrying this connection's id.</summary>
    public HttpClient Http { get; }

    /// <summary>Connects and waits until the server has stored the connection (its WsConnected message).</summary>
    public static Task<HubClient> ConnectAsync(WebApplicationFactory<Program> api, TestUser? user)
    {
        var http = api.Client(user);
        return ConnectCoreAsync(api, http, user?.Token);
    }

    /// <summary>Connects using a raw bearer token (e.g., a guest session JWT) and waits for WsConnected.</summary>
    public static Task<HubClient> ConnectWithTokenAsync(WebApplicationFactory<Program> api, string token)
    {
        var http = api.Client();
        http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return ConnectCoreAsync(api, http, token);
    }

    private static async Task<HubClient> ConnectCoreAsync(WebApplicationFactory<Program> api, HttpClient http, string? token)
    {
        var connection = new HubConnectionBuilder()
            .WithUrl(new Uri(api.Server.BaseAddress, "hubs/websocket"), options =>
            {
                options.HttpMessageHandlerFactory = _ => api.Server.CreateHandler();
                options.Transports = HttpTransportType.LongPolling;
                if (!string.IsNullOrEmpty(token))
                {
                    options.AccessTokenProvider = () => Task.FromResult<string?>(token);
                }
            })
            .Build();

        var client = new HubClient(connection, http);
        await connection.StartAsync();

        var connected = await client.NextEnvelopeAsync(WebSocketEnum.MessageContentType.WsConnected);
        Assert.Equal("NotifyConnectionId", connected.GetProperty("action").GetString());
        Assert.Equal(connection.ConnectionId, connected.GetProperty("data").GetProperty("message").GetString());
        client.Http.DefaultRequestHeaders.Add(WsConnectionIdHeader, connection.ConnectionId);
        return client;
    }

    public Task<HttpResponseMessage> PostAsync(string url, object? body = null) =>
        Http.PostAsync(url, body == null
            ? new StringContent(string.Empty, new MediaTypeHeaderValue("application/json"))
            : JsonContent.Create(body));

    /// <summary>Waits for the next message of <paramref name="type"/> and returns its content (<c>data.message</c>).</summary>
    public async Task<JsonElement> NextAsync(WebSocketEnum.MessageContentType type, int timeoutSeconds = 10) =>
        (await NextEnvelopeAsync(type, timeoutSeconds)).GetProperty("data").GetProperty("message");

    /// <summary>Waits for the next message of <paramref name="type"/> and returns the whole message.</summary>
    public async Task<JsonElement> NextEnvelopeAsync(WebSocketEnum.MessageContentType type, int timeoutSeconds = 10)
    {
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(timeoutSeconds));
        try
        {
            return await Channel(type).Reader.ReadAsync(timeout.Token);
        }
        catch (OperationCanceledException)
        {
            throw new TimeoutException($"No '{type}' message within {timeoutSeconds}s");
        }
    }

    private Channel<JsonElement> Channel(WebSocketEnum.MessageContentType type) =>
        _received.GetOrAdd(type, _ => System.Threading.Channels.Channel.CreateUnbounded<JsonElement>());

    public async ValueTask DisposeAsync()
    {
        await Connection.DisposeAsync();
        Http.Dispose();
    }
}
