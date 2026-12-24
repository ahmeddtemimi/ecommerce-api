namespace EcommerceApi.Services;

public record PriceBreakdown(decimal Subtotal, decimal Discount, decimal Shipping, decimal Total);

/// <summary>
/// Single source of truth for money math. The cart preview, the checkout
/// response and the stored order all come from here, so the customer can
/// never see two different totals for the same order.
///
/// Rules:
///   Subtotal = sum(unit price * quantity)
///   Discount = 10% of subtotal when promo code SAVE10 is applied, else 0
///   Shipping = 6.99 flat, free when (subtotal - discount) >= 75.00,
///              and 0 for an empty cart
///   Total    = subtotal - discount + shipping
/// Every component is rounded to 2 decimals before the total is computed.
/// </summary>
public class PricingService
{
    public const string PromoCodeSave10 = "SAVE10";
    public const decimal StandardShipping = 6.99m;
    public const decimal FreeShippingThreshold = 75.00m;

    public PriceBreakdown Calculate(IEnumerable<(decimal UnitPrice, int Quantity)> lines, string? promoCode)
    {
        var subtotal = Round(lines.Sum(l => l.UnitPrice * l.Quantity));

        var discount = IsValidPromo(promoCode)
            ? Round(subtotal * 0.10m)
            : 0m;

        var shipping = subtotal == 0m || subtotal - discount >= FreeShippingThreshold
            ? 0m
            : StandardShipping;

        var total = Round(subtotal - discount + shipping);
        return new PriceBreakdown(subtotal, discount, shipping, total);
    }

    public bool IsValidPromo(string? promoCode) =>
        string.Equals(promoCode?.Trim(), PromoCodeSave10, StringComparison.OrdinalIgnoreCase);

    private static decimal Round(decimal value) =>
        Math.Round(value, 2, MidpointRounding.AwayFromZero);
}
