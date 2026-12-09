using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Category;
using QuizMate.Domain.Common;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.Categories
{
    /// <summary>Category use cases. Reads are anonymous; every change requires an admin.</summary>
    internal sealed class CategoryService : ICategoryService
    {
        private readonly ICategoryRepository _categories;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;

        public CategoryService(ICategoryRepository categories
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser)
        {
            _categories = categories;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
        }

        public Task<List<CategoryResponse>> ListAsync(CategoryListing listing, CancellationToken cancellationToken)
        {
            var query = _categories.GetQuery().AsNoTracking();
            query = listing switch
            {
                CategoryListing.Featured => query.Where(c => c.IsFeatured),
                CategoryListing.Popular => query.OrderByDescending(c => c.Quizzes.Count(q => q.IsPublic)),
                CategoryListing.RecentlyAdded => query.OrderByDescending(c => c.CreatedAt),
                _ => query,
            };
            return query.Select(CategoryResponse.GetSelection()).ToListAsync(cancellationToken);
        }

        public async Task<CategoryResponse> GetByIdAsync(int id, CancellationToken cancellationToken) =>
            await _categories.GetQuery().AsNoTracking()
                    .Where(c => c.Id == id)
                    .Select(CategoryResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw NotFoundException.For(nameof(Category), id);

        public async Task<CategoryResponse> GetBySlugAsync(string slug, CancellationToken cancellationToken) =>
            await _categories.GetQuery().AsNoTracking()
                    .Where(c => c.Slug == slug)
                    .Select(CategoryResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw NotFoundException.For(nameof(Category), slug);

        public async Task<CategoryResponse> CreateAsync(CreateCategoryRequestDto request, CancellationToken cancellationToken)
        {
            EnsureAdmin();
            var category = Category.Create(request.Name, request.Description, request.Image, request.ColorPreset);
            _categories.Add(category);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetByIdAsync(category.Id, cancellationToken);
        }

        public async Task<CategoryResponse> UpdateAsync(int id, UpdateCategoryRequestDto request, CancellationToken cancellationToken)
        {
            var category = await LoadForChangeAsync(id, cancellationToken);
            category.Update(request.Name, request.Description, request.Image, request.ColorPreset);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetByIdAsync(id, cancellationToken);
        }

        public async Task<CategoryResponse> ToggleFeaturedAsync(int id, CancellationToken cancellationToken)
        {
            var category = await LoadForChangeAsync(id, cancellationToken);
            category.ToggleFeatured();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetByIdAsync(id, cancellationToken);
        }

        public async Task DeleteAsync(int id, CancellationToken cancellationToken)
        {
            var category = await LoadForChangeAsync(id, cancellationToken);
            _categories.Remove(category);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        private async Task<Category> LoadForChangeAsync(int id, CancellationToken cancellationToken)
        {
            EnsureAdmin();
            return await _categories.GetAsync(c => c.Id == id, cancellationToken)
                ?? throw NotFoundException.For(nameof(Category), id);
        }

        private void EnsureAdmin()
        {
            if (!_currentUser.IsAdmin)
            {
                throw new ForbiddenException("Only administrators can change categories.");
            }
        }
    }
}
