using QuizMate.Application.Abstractions;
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
        private readonly IQuizLeaderboardManager _leaderboardManager;
        private readonly IQuizLeaderboardEntryProvider _entryProvider;
        private readonly ICurrentUser _currentUser;

        public QuizLeaderboardQueryService(IQuizPermissionChecker quizPermissions
            , ILeaderboardStore leaderboardStore
            , IQuizLeaderboardManager leaderboardManager
            , IQuizLeaderboardEntryProvider entryProvider
            , ICurrentUser currentUser)
        {
            _quizPermissions = quizPermissions;
            _leaderboardStore = leaderboardStore;
            _leaderboardManager = leaderboardManager;
            _entryProvider = entryProvider;
            _currentUser = currentUser;
        }

        public async Task<QuizLeaderboardResponse> GetAsync(int quizId
            , GetQuizLeaderboardRequest request
            , CancellationToken cancellationToken)
        {
            await _quizPermissions.EnsureCanReadAsync(quizId, cancellationToken);
            await _leaderboardManager.EnsurePopulatedAsync(quizId, cancellationToken);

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

            var entriesByUser = await _entryProvider.GetByUsersAsync(quizId, userIdsToLoad, cancellationToken);
            var entries = LeaderboardRanking.ToRankedEntries(topEntries, entriesByUser);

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
    }
}
