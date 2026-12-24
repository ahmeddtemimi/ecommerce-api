using System.ComponentModel.DataAnnotations;

namespace EcommerceApi.Dtos;

// ---------- Auth ----------
public record RegisterRequest(
    [Required, StringLength(100, MinimumLength = 2)] string Name,
    [Required, EmailAddress] string Email,
    [Required, StringLength(100, MinimumLength = 8)] string Password);

public record LoginRequest(
    [Required, EmailAddress] string Email,
    [Required] string Password);

public record AuthResponse(string Token, string Name, string Email);

// ---------- Products ----------
public record ProductDto(int Id, string Name, string Description, decimal Price,
    string Category, int Stock, string ImageUrl);

public record ProductUpsertRequest(
    [Required, StringLength(200, MinimumLength = 3)] string Name,
    [Required, StringLength(2000)] string Description,
    [Range(0.01, 100000)] decimal Price,
    [Required, StringLength(60)] string Category,
    [Range(0, 100000)] int Stock,
    [StringLength(500)] string? ImageUrl);

// ---------- Cart ----------
public record AddToCartRequest([Range(1, int.MaxValue)] int ProductId,
    [Range(1, 99)] int Quantity = 1);

public record UpdateCartItemRequest([Range(1, 99)] int Quantity);

public record CartItemDto(int Id, int ProductId, string ProductName, string ImageUrl,
    decimal UnitPrice, int Quantity, decimal LineTotal);

public record CartDto(IReadOnlyList<CartItemDto> Items, decimal Subtotal,
    decimal Discount, decimal Shipping, decimal Total, string? PromoCode);

// ---------- Orders ----------
public record CheckoutRequest([StringLength(30)] string? PromoCode);

public record OrderItemDto(int ProductId, string ProductName, decimal UnitPrice,
    int Quantity, decimal LineTotal);

public record OrderDto(int Id, DateTime CreatedAt, string Status, string? PromoCode,
    decimal Subtotal, decimal Discount, decimal Shipping, decimal Total,
    IReadOnlyList<OrderItemDto> Items);

// ---------- Errors ----------
public record ApiError(string Code, string Message);
