using System.Text.Json;
using Xunit;

namespace Affiliate.Api.Tests;

public sealed class PublicCatalogTests
{
    [Fact]
    public void PublicProductExposesOnlyShopperFields()
    {
        var product = new ProgramDto(Guid.NewGuid(), "Semester Tracker", "Track your CGPA.",
            "/products/semester-tracker-cgpa", "semester-tracker-cgpa", 2500, "GHS",
            "https://api.example.invalid/api/product-images/00000000-0000-0000-0000-000000000001", true);

        var json = JsonSerializer.Serialize(PublicCatalogEndpoints.ToPublic(product),
            new JsonSerializerOptions(JsonSerializerDefaults.Web));
        using var document = JsonDocument.Parse(json);
        var names = document.RootElement.EnumerateObject().Select(x => x.Name).Order().ToArray();

        Assert.Equal(["currency", "description", "name", "photoUrl", "priceMinor", "slug"], names);
    }
}
