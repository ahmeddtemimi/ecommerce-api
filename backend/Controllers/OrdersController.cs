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
[Route("api/orders")]
public class OrdersController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly PricingService _pricing;

    public OrdersController(AppDbContext db, PricingService pricing)
    {
        _db = db;
        _pricing = pricing;
    }

    /// <summary>Checkout: converts the current cart into an order and clears the cart.</summary>
    [HttpPost]
    public async Task<ActionResult<OrderDto>> Checkout(CheckoutRequest request)
    {
        if (!string.IsNullOrWhiteSpace(request.PromoCode) && !_pricing.IsValidPromo(request.PromoCode))
        {
            return BadRequest(new ApiError("INVALID_PROMO", "This promo code is not valid."));
        }

        var userId = User.GetUserId();
        var cartItems = await _db.CartItems
            .Include(c => c.Product)
            .Where(c => c.UserId == userId)
            .ToListAsync();

        if (cartItems.Count == 0)
        {
            return BadRequest(new ApiError("EMPTY_CART", "Your cart is empty."));
        }

        foreach (var item in cartItems)
        {
            if (item.Quantity > item.Product.Stock)
            {
                return BadRequest(new ApiError("INSUFFICIENT_STOCK",
                    $"Only {item.Product.Stock} unit(s) of '{item.Product.Name}' are in stock."));
            }
        }

        // Same PricingService as the cart preview: the charged total always
        // matches the total the customer saw, shipping included.
        var breakdown = _pricing.Calculate(
            cartItems.Select(i => (i.Product.Price, i.Quantity)), request.PromoCode);

        var order = new Order
        {
            UserId = userId,
            PromoCode = _pricing.IsValidPromo(request.PromoCode) ? PricingService.PromoCodeSave10 : null,
            Subtotal = breakdown.Subtotal,
            Discount = breakdown.Discount,
            Shipping = breakdown.Shipping,
            Total = breakdown.Total,
            Items = cartItems.Select(i => new OrderItem
            {
                ProductId = i.ProductId,
                ProductName = i.Product.Name,
                UnitPrice = i.Product.Price,
                Quantity = i.Quantity
            }).ToList()
        };

        foreach (var item in cartItems)
        {
            item.Product.Stock -= item.Quantity;
        }

        _db.Orders.Add(order);
        _db.CartItems.RemoveRange(cartItems);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = order.Id }, ToDto(order));
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<OrderDto>>> GetHistory()
    {
        var userId = User.GetUserId();
        var orders = await _db.Orders
            .Include(o => o.Items)
            .Where(o => o.UserId == userId)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync();
        return Ok(orders.Select(ToDto).ToList());
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<OrderDto>> GetById(int id)
    {
        var userId = User.GetUserId();
        var order = await _db.Orders
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == id && o.UserId == userId);

        return order is null
            ? NotFound(new ApiError("ORDER_NOT_FOUND", $"Order {id} does not exist."))
            : Ok(ToDto(order));
    }

    private static OrderDto ToDto(Order o) => new(
        o.Id, o.CreatedAt, o.Status, o.PromoCode,
        o.Subtotal, o.Discount, o.Shipping, o.Total,
        o.Items.Select(i => new OrderItemDto(
            i.ProductId, i.ProductName, i.UnitPrice, i.Quantity,
            Math.Round(i.UnitPrice * i.Quantity, 2))).ToList());
}
