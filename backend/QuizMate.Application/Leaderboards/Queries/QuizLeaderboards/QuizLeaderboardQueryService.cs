using QuizMate.Application.Abstractions;
using QuizMate.Application.Leaderboards.Policies;
using QuizMate.Application.Quizzes;
using QuizMate.Contracts.Leaderboards.Requests;
using QuizMate.Contracts.Leaderboards.Responses;

namespace QuizMate.Application.Leaderboards.Queries.QuizLeaderboards
{
    /// <summary>Leaderboard reads. Anyone who can read the quiz can read its leaderboard (ADR 0003).</summary>
    internal sealed class QuizLeaderboardQueryService : IQuizLeaderboardQueryService
    {
        private readonly IQuizPermissionChecker _quizPermissions;
        private readonly ILeaderboardStore _leaderboardStore;
        private readonly IQuizLeaderboardRebuilder _rebuilder;
        private readonly IQuizLeaderboardEntryReader _entryReader;
        private readonly ICurrentUser _currentUser;

        public QuizLeaderboardQueryService(IQuizPermissionChecker quizPermissions
            , ILeaderboardStore leaderboardStore
            , IQuizLeaderboardRebuilder rebuilder
            , IQuizLeaderboardEntryReader entryReader
            , ICurrentUser currentUser)
        {
            _quizPermissions = quizPermissions;
            _leaderboardStore = leaderboardStore;
            _rebuilder = rebuilder;
            _entryReader = entryReader;
            _currentUser = currentUser;
        }

        public async Task<QuizLeaderboardResponse> GetAsync(int quizId
            , GetQuizLeaderboardRequest request
            , CancellationToken cancellationToken)
        {
            await _quizPermissions.EnsureCanReadAsync(quizId, cancellationToken);
            await EnsurePopulatedAsync(quizId, cancellationToken);

            var currentUserId = _currentUser.Id;
            var topEntries = await _leaderboardStore.GetTopAsync(quizId, request.Top, cancellationToken);
            var currentUserRank = await _leaderboardStore.GetRankAsync(quizId, currentUserId, cancellationToken);
            var totalRankedUsers = await _leaderboardStore.GetTotalCountAsync(quizId, cancellationToken);

            var userIdsToLoad = topEntries.Select(entry => entry.UserId).ToHashSet();
            if (currentUserRank.HasValue)
            {
                userIdsToLoad.Add(currentUserId);
            }

            if (userIdsToLoad.Count == 0)
            {
                return new QuizLeaderboardResponse
                {
                    QuizId = quizId,
                    Entries = [],
                    CurrentUserRank = null,
                    CurrentUserEntry = null,
                    TotalRankedUsers = totalRankedUsers,
                };
            }

            var entriesByUser = await _entryReader.GetByUsersAsync(quizId, userIdsToLoad, cancellationToken);
            var entries = new List<QuizLeaderboardEntryResponse>(topEntries.Count);
            for (var index = 0; index < topEntries.Count; index++)
            {
                if (entriesByUser.TryGetValue(topEntries[index].UserId, out var entry))
                {
                    entry.Rank = index + 1;
                    entries.Add(entry);
                }
            }

            QuizLeaderboardEntryResponse? currentUserEntry = null;
            if (currentUserRank.HasValue && entriesByUser.TryGetValue(currentUserId, out var currentUserDetails))
            {
                currentUserDetails.Rank = currentUserRank.Value;
                currentUserEntry = currentUserDetails;
            }

            return new QuizLeaderboardResponse
            {
                QuizId = quizId,
                Entries = entries,
                CurrentUserRank = currentUserRank,
                CurrentUserEntry = currentUserEntry,
                TotalRankedUsers = totalRankedUsers,
            };
        }

        private async Task EnsurePopulatedAsync(int quizId, CancellationToken cancellationToken)
        {
            if (await _leaderboardStore.ExistsAsync(quizId, cancellationToken))
            {
                return;
            }

            if (await _rebuilder.TryRebuildAsync(quizId, onlyIfMissing: true, cancellationToken))
            {
                return;
            }

            for (var attempt = 0; attempt < QuizLeaderboardDefaults.LockWaitMaxAttempts; attempt++)
            {
                await Task.Delay(QuizLeaderboardDefaults.LockWaitInterval, cancellationToken);
                if (await _leaderboardStore.ExistsAsync(quizId, cancellationToken))
                {
                    return;
                }
            }
        }
    }
}
