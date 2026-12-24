using EcommerceApi.Models;

namespace EcommerceApi.Data;

public static class SeedData
{
    public static void Seed(AppDbContext db)
    {
        if (!db.Users.Any(u => u.Email == "demo@demo.local"))
        {
            db.Users.Add(new User
            {
                Name = "Demo Customer",
                Email = "demo@demo.local",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Demo123456!")
            });
        }

        if (!db.Products.Any())
        {
            db.Products.AddRange(
                new Product { Name = "Wireless Noise-Cancelling Headphones", Description = "Over-ear headphones with active noise cancellation, 40-hour battery life and Bluetooth 5.3.", Price = 129.99m, Category = "Audio", Stock = 42, ImageUrl = "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800" },
                new Product { Name = "Mechanical Keyboard 75%", Description = "Hot-swappable mechanical keyboard with tactile switches and PBT keycaps.", Price = 89.50m, Category = "Accessories", Stock = 65, ImageUrl = "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800" },
                new Product { Name = "USB-C Docking Station", Description = "11-in-1 dock with dual 4K HDMI, ethernet, SD reader and 100W power delivery.", Price = 149.00m, Category = "Accessories", Stock = 30, ImageUrl = "https://images.unsplash.com/photo-1625842268584-8f3296236761?w=800" },
                new Product { Name = "27-inch 4K Monitor", Description = "IPS panel, 99% sRGB, height-adjustable stand, USB-C with 65W charging.", Price = 399.99m, Category = "Displays", Stock = 18, ImageUrl = "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=800" },
                new Product { Name = "Ergonomic Wireless Mouse", Description = "Vertical ergonomic design, silent clicks, multi-device pairing.", Price = 49.99m, Category = "Accessories", Stock = 120, ImageUrl = "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800" },
                new Product { Name = "Portable SSD 1TB", Description = "NVMe portable drive, up to 1050 MB/s read, USB-C, aluminium enclosure.", Price = 109.99m, Category = "Storage", Stock = 54, ImageUrl = "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=800" },
                new Product { Name = "Smart Speaker Mini", Description = "Compact smart speaker with voice assistant and multi-room audio.", Price = 59.99m, Category = "Audio", Stock = 80, ImageUrl = "https://images.unsplash.com/photo-1589003077984-894e133dabab?w=800" },
                new Product { Name = "Laptop Stand Aluminium", Description = "Adjustable aluminium stand, folds flat, supports up to 17-inch laptops.", Price = 39.95m, Category = "Accessories", Stock = 95, ImageUrl = "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800" },
                new Product { Name = "Webcam 1080p with Ring Light", Description = "Full HD webcam with autofocus, dual microphones and adjustable ring light.", Price = 69.99m, Category = "Video", Stock = 47, ImageUrl = "https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?w=800" },
                new Product { Name = "Bluetooth Earbuds Pro", Description = "True-wireless earbuds with ANC, wireless charging and IPX5 rating.", Price = 79.99m, Category = "Audio", Stock = 110, ImageUrl = "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800" },
                new Product { Name = "USB Flash Drive 128GB", Description = "USB 3.2 flash drive with metal casing and keyring loop.", Price = 19.99m, Category = "Storage", Stock = 200, ImageUrl = "https://images.unsplash.com/photo-1618410320928-25228d811631?w=800" },
                new Product { Name = "Desk Lamp with Wireless Charger", Description = "LED desk lamp, 5 colour temperatures, built-in 10W wireless charging pad.", Price = 54.50m, Category = "Home Office", Stock = 38, ImageUrl = "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800" }
            );
        }

        db.SaveChanges();
    }
}
