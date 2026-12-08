using QuizMate.Application.Abstractions;
using QuizMate.Application.Interfaces;
using QuizMate.Contracts.Category;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.Categories
{
    /// <summary>Category use cases. Reads are anonymous; every change requires an admin.</summary>
    internal sealed class CategoryService(IUnitOfWork unitOfWork, ICurrentUser currentUser)
    {
        private ICategoryRepository Categories => unitOfWork.CategoryRepository;

        public Task<List<CategoryDto>> ListAsync(CategoryListing listing, CancellationToken cancellationToken) =>
            Categories.ListAsync(CategoryProjections.ToDto, listing, cancellationToken);

        public async Task<CategoryDto> GetByIdAsync(string id, CancellationToken cancellationToken) =>
            await Categories.FindByIdAsync(id, CategoryProjections.ToDto, cancellationToken)
                ?? throw NotFoundException.For(nameof(Category), id);

        public async Task<CategoryDto> GetBySlugAsync(string slug, CancellationToken cancellationToken) =>
            await Categories.FindBySlugAsync(slug, CategoryProjections.ToDto, cancellationToken)
                ?? throw NotFoundException.For(nameof(Category), slug);

        public async Task<CategoryDto> CreateAsync(CreateCategoryRequestDto request, CancellationToken cancellationToken)
        {
            EnsureAdmin();
            var category = Category.Create(request.Name, request.Description, request.Image, request.ColorPreset);
            Categories.Add(category);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetByIdAsync(category.Id, cancellationToken);
        }

        public async Task<CategoryDto> UpdateAsync(string id, UpdateCategoryRequestDto request, CancellationToken cancellationToken)
        {
            var category = await LoadForChangeAsync(id, cancellationToken);
            category.Update(request.Name, request.Description, request.Image, request.ColorPreset);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetByIdAsync(id, cancellationToken);
        }

        public async Task<CategoryDto> ToggleFeaturedAsync(string id, CancellationToken cancellationToken)
        {
            var category = await LoadForChangeAsync(id, cancellationToken);
            category.ToggleFeatured();
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetByIdAsync(id, cancellationToken);
        }

        public async Task DeleteAsync(string id, CancellationToken cancellationToken)
        {
            var category = await LoadForChangeAsync(id, cancellationToken);
            Categories.Remove(category);
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }

        private async Task<Category> LoadForChangeAsync(string id, CancellationToken cancellationToken)
        {
            EnsureAdmin();
            return await Categories.GetForUpdateAsync(id, cancellationToken)
                ?? throw NotFoundException.For(nameof(Category), id);
        }

        private void EnsureAdmin()
        {
            if (!currentUser.IsAdmin)
            {
                throw new ForbiddenException("Only administrators can change categories.");
            }
        }
    }
}
