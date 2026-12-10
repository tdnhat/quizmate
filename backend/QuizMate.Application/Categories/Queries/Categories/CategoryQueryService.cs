using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Common;
using QuizMate.Contracts.Categories.Requests;
using QuizMate.Contracts.Categories.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Domain.Categories.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Categories.Queries.Categories
{
    internal sealed class CategoryQueryService : ICategoryQueryService
    {
        private readonly ICategoryRepository _categoryRepository;
        private readonly ICurrentUser _currentUser;

        public CategoryQueryService(ICategoryRepository categoryRepository
            , ICurrentUser currentUser)
        {
            _categoryRepository = categoryRepository;
            _currentUser = currentUser;
        }

        public Task<List<CategoryResponse>> ListAsync(CategoryListing listing, CancellationToken cancellationToken)
        {
            var query = _categoryRepository.GetQuery(category => category.IsActive)
                .AsNoTracking();

            query = listing switch
            {
                CategoryListing.Featured => query
                    .Where(category => category.IsFeatured)
                    .OrderBy(category => category.DisplayOrder)
                    .ThenBy(category => category.Id),
                CategoryListing.Popular => query
                    .OrderByDescending(category => category.Quizzes.Count(quiz => quiz.IsPublic && quiz.Status == QuizStatus.Published))
                    .ThenBy(category => category.DisplayOrder)
                    .ThenBy(category => category.Id),
                CategoryListing.RecentlyAdded => query
                    .OrderByDescending(category => category.CreatedAt)
                    .ThenByDescending(category => category.Id),
                _ => query
                    .OrderBy(category => category.DisplayOrder)
                    .ThenBy(category => category.Id),
            };
            return query.Select(CategoryResponse.GetSelection()).ToListAsync(cancellationToken);
        }

        public Task<PagingResult<CategoryResponse>> ListManageAsync(ListCategoriesRequest request, CancellationToken cancellationToken)
        {
            if (!_currentUser.IsAdmin)
            {
                throw new ForbiddenException("Only administrators can manage categories.");
            }

            var query = _categoryRepository.GetQuery().AsNoTracking();

            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                var search = request.Search.Trim();
                query = query.Where(category => category.Name.Contains(search)
                    || (category.Description != null && category.Description.Contains(search)));
            }

            if (request.ParentCategoryId.HasValue)
            {
                query = query.Where(category => category.ParentCategoryId == request.ParentCategoryId.Value);
            }

            if (request.IsActive.HasValue)
            {
                query = query.Where(category => category.IsActive == request.IsActive.Value);
            }

            if (request.IsFeatured.HasValue)
            {
                query = query.Where(category => category.IsFeatured == request.IsFeatured.Value);
            }

            return query
                .OrderBy(category => category.DisplayOrder)
                .ThenBy(category => category.Id)
                .Select(CategoryResponse.GetSelection(includeDraftReferences: true))
                .ToPagingResultAsync(request, cancellationToken);
        }

        public async Task<CategoryResponse> GetByIdAsync(int id, CancellationToken cancellationToken) =>
            await _categoryRepository.GetQuery(category => category.Id == id && category.IsActive)
                    .AsNoTracking()
                    .Select(CategoryResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Category not found.");

        public async Task<CategoryResponse> GetBySlugAsync(string slug, CancellationToken cancellationToken) =>
            await _categoryRepository.GetQuery(category => category.Slug == slug && category.IsActive)
                    .AsNoTracking()
                    .Select(CategoryResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Category not found.");
    }
}
