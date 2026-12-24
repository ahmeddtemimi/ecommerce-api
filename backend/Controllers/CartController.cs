using EcommerceApi.Data;
using EcommerceApi.Dtos;
using EcommerceApi.Models;
using EcommerceApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EcommerceApi.Controllers;

[ApiController]
[Authorize]
[Route("api/cart")]
public class CartController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly PricingService _pricing;

    public CartController(AppDbContext db, PricingService pricing)
    {
        _db = db;
        _pricing = pricing;
    }

    [HttpGet]
    public async Task<ActionResult<CartDto>> GetCart([FromQuery] string? promoCode) =>
        Ok(await BuildCartDto(User.GetUserId(), promoCode));

    [HttpPost("items")]
    public async Task<ActionResult<CartDto>> AddItem(AddToCartRequest request)
    {
        var product = await _db.Products.FindAsync(request.ProductId);
        if (product is null)
        {
            return NotFound(new ApiError("PRODUCT_NOT_FOUND", $"Product {request.ProductId} does not exist."));
        }

        var userId = User.GetUserId();
        var existing = await _db.CartItems
            .FirstOrDefaultAsync(c => c.UserId == userId && c.ProductId == request.ProductId);

        var newQuantity = (existing?.Quantity ?? 0) + request.Quantity;
        if (newQuantity > product.Stock)
        {
            return BadRequest(new ApiError("INSUFFICIENT_STOCK",
                $"Only {product.Stock} unit(s) of '{product.Name}' are in stock."));
        }

        if (existing is null)
        {
            _db.CartItems.Add(new CartItem
            {
                UserId = userId,
                ProductId = request.ProductId,
                Quantity = request.Quantity
            });
        }
        else
        {
            existing.Quantity = newQuantity;
        }

        await _db.SaveChangesAsync();
        return Ok(await BuildCartDto(userId, null));
    }

    [HttpPut("items/{itemId:int}")]
    public async Task<ActionResult<CartDto>> UpdateItem(int itemId, UpdateCartItemRequest request)
    {
        var item = await FindOwnItem(itemId);
        if (item is null)
        {
            return NotFound(new ApiError("CART_ITEM_NOT_FOUND", "Cart item does not exist."));
        }

        if (request.Quantity > item.Product.Stock)
        {
            return BadRequest(new ApiError("INSUFFICIENT_STOCK",
                $"Only {item.Product.Stock} unit(s) of '{item.Product.Name}' are in stock."));
        }

        item.Quantity = request.Quantity;
        await _db.SaveChangesAsync();
        return Ok(await BuildCartDto(User.GetUserId(), null));
    }

    [HttpDelete("items/{itemId:int}")]
    public async Task<ActionResult<CartDto>> RemoveItem(int itemId)
    {
        var item = await FindOwnItem(itemId);
        if (item is null)
        {
            return NotFound(new ApiError("CART_ITEM_NOT_FOUND", "Cart item does not exist."));
        }

        _db.CartItems.Remove(item);
        await _db.SaveChangesAsync();
        return Ok(await BuildCartDto(User.GetUserId(), null));
    }

    private Task<CartItem?> FindOwnItem(int itemId)
    {
        var userId = User.GetUserId();
        return _db.CartItems
            .Include(c => c.Product)
            .FirstOrDefaultAsync(c => c.Id == itemId && c.UserId == userId);
    }

    internal async Task<CartDto> BuildCartDto(int userId, string? promoCode)
    {
        var items = await _db.CartItems
            .Include(c => c.Product)
            .Where(c => c.UserId == userId)
            .OrderBy(c => c.Id)
            .ToListAsync();

        var breakdown = _pricing.Calculate(
            items.Select(i => (i.Product.Price, i.Quantity)), promoCode);

        return new CartDto(
            items.Select(i => new CartItemDto(
                i.Id, i.ProductId, i.Product.Name, i.Product.ImageUrl,
                i.Product.Price, i.Quantity,
                Math.Round(i.Product.Price * i.Quantity, 2))).ToList(),
            breakdown.Subtotal, breakdown.Discount, breakdown.Shipping, breakdown.Total,
            _pricing.IsValidPromo(promoCode) ? PricingService.PromoCodeSave10 : null);
    }
}
