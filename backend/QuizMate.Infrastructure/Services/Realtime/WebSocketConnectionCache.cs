namespace QuizMate.Infrastructure.Services.Realtime
{
    /// <summary>
    /// The open connections of this API instance, kept in memory: which user owns each connection and which hub
    /// keys (see <see cref="WebsocketHelper.GetHubKey"/>) each connection subscribed to. SignalR connections live on
    /// one instance, so running several instances needs a shared store (and a SignalR backplane) instead.
    /// </summary>
    internal sealed class WebSocketConnectionCache
    {
        private readonly object _lock = new();
        private readonly Dictionary<string, int> _connectionUsers = new();
        private readonly Dictionary<int, HashSet<string>> _userConnections = new();
        private readonly Dictionary<string, HashSet<string>> _connectionHubs = new();

        public void AddConnection(int userId, string connectionId)
        {
            lock (_lock)
            {
                RemoveConnectionLocked(connectionId);
                _connectionUsers[connectionId] = userId;
                GetOrAdd(_userConnections, userId).Add(connectionId);
            }
        }

        public void RemoveConnection(string connectionId)
        {
            lock (_lock)
            {
                RemoveConnectionLocked(connectionId);
            }
        }

        /// <summary>Adds the hub keys to a stored connection; returns false when the connection is unknown.</summary>
        public bool AddHubs(string connectionId, IEnumerable<string> hubKeys)
        {
            lock (_lock)
            {
                if (!_connectionUsers.ContainsKey(connectionId))
                {
                    return false;
                }

                GetOrAdd(_connectionHubs, connectionId).UnionWith(hubKeys);
                return true;
            }
        }

        /// <summary>Removes the hub keys, or every key starting with <paramref name="hubKeyPrefix"/> when no keys are given.</summary>
        public void RemoveHubs(string connectionId, IEnumerable<string>? hubKeys, string hubKeyPrefix)
        {
            lock (_lock)
            {
                if (!_connectionHubs.TryGetValue(connectionId, out var hubs))
                {
                    return;
                }

                if (hubKeys == null)
                {
                    hubs.RemoveWhere(hubKey => hubKey.StartsWith(hubKeyPrefix, StringComparison.Ordinal));
                }
                else
                {
                    hubs.ExceptWith(hubKeys);
                }
            }
        }

        /// <summary>The connections of <paramref name="userIds"/>; with a hub key, only those subscribed to it.</summary>
        public IList<string> GetConnections(IEnumerable<int> userIds, string? hubKey = null)
        {
            lock (_lock)
            {
                return userIds
                    .Distinct()
                    .SelectMany(userId => _userConnections.TryGetValue(userId, out var connections) ? connections : Enumerable.Empty<string>())
                    .Where(connectionId => hubKey == null
                        || _connectionHubs.TryGetValue(connectionId, out var hubs) && hubs.Contains(hubKey))
                    .ToList();
            }
        }

        private void RemoveConnectionLocked(string connectionId)
        {
            _connectionHubs.Remove(connectionId);
            if (!_connectionUsers.Remove(connectionId, out var userId))
            {
                return;
            }

            if (_userConnections.TryGetValue(userId, out var connections) && connections.Remove(connectionId) && connections.Count == 0)
            {
                _userConnections.Remove(userId);
            }
        }

        private static HashSet<string> GetOrAdd<TKey>(Dictionary<TKey, HashSet<string>> dictionary, TKey key) where TKey : notnull
        {
            if (!dictionary.TryGetValue(key, out var set))
            {
                set = new HashSet<string>(StringComparer.Ordinal);
                dictionary[key] = set;
            }
            return set;
        }
    }
}
