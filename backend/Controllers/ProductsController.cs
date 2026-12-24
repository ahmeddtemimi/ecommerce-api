using EcommerceApi.Data;
using EcommerceApi.Dtos;
using EcommerceApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EcommerceApi.Controllers;

[ApiController]
[Route("api/products")]
public class ProductsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ProductsController(AppDbContext db) => _db = db;

    /// <summary>List products, optionally filtered by search text and/or category.</summary>
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ProductDto>>> GetAll(
        [FromQuery] string? search, [FromQuery] string? category)
    {
        var query = _db.Products.AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(p => p.Name.ToLower().Contains(term)
                                     || p.Description.ToLower().Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(category))
        {
            query = query.Where(p => p.Category == category);
        }

        var products = await query.OrderBy(p => p.Name).ToListAsync();
        return Ok(products.Select(ToDto).ToList());
    }

    [HttpGet("categories")]
    public async Task<ActionResult<IReadOnlyList<string>>> GetCategories() =>
        Ok(await _db.Products.Select(p => p.Category).Distinct().OrderBy(c => c).ToListAsync());

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProductDto>> GetById(int id)
    {
        var product = await _db.Products.FindAsync(id);
        return product is null
            ? NotFound(new ApiError("PRODUCT_NOT_FOUND", $"Product {id} does not exist."))
            : Ok(ToDto(product));
    }

    [Authorize]
    [HttpPost]
    public async Task<ActionResult<ProductDto>> Create(ProductUpsertRequest request)
    {
        var product = new Product
        {
            Name = request.Name.Trim(),
            Description = request.Description.Trim(),
            Price = request.Price,
            Category = request.Category.Trim(),
            Stock = request.Stock,
            ImageUrl = request.ImageUrl ?? string.Empty
        };
        _db.Products.Add(product);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = product.Id }, ToDto(product));
    }

    [Authorize]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<ProductDto>> Update(int id, ProductUpsertRequest request)
    {
        var product = await _db.Products.FindAsync(id);
        if (product is null)
        {
            return NotFound(new ApiError("PRODUCT_NOT_FOUND", $"Product {id} does not exist."));
        }

        product.Name = request.Name.Trim();
        product.Description = request.Description.Trim();
        product.Price = request.Price;
        product.Category = request.Category.Trim();
        product.Stock = request.Stock;
        product.ImageUrl = request.ImageUrl ?? string.Empty;
        await _db.SaveChangesAsync();
        return Ok(ToDto(product));
    }

    [Authorize]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var product = await _db.Products.FindAsync(id);
        if (product is null)
        {
            return NotFound(new ApiError("PRODUCT_NOT_FOUND", $"Product {id} does not exist."));
        }

        _db.Products.Remove(product);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    private static ProductDto ToDto(Product p) =>
        new(p.Id, p.Name, p.Description, p.Price, p.Category, p.Stock, p.ImageUrl);
}
