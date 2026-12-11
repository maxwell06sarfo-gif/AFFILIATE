using Microsoft.Extensions.Configuration;
using Xunit;

namespace Affiliate.Api.Tests;

public sealed class ReferralConfigurationTests
{
    [Theory]
    [InlineData("semester-tracker-cgpa", true)]
    [InlineData("Semester-Tracker", false)]
    [InlineData("next/product", false)]
    [InlineData("-product", false)]
    [InlineData("product-", false)]
    [InlineData("product--tracker", false)]
    public void ProductSlugsCanBeUsedAsSinglePathSegments(string value, bool expected) =>
        Assert.Equal(expected, ReferralEndpoints.IsSlug(value));

    [Theory]
    [InlineData("https://payhip.com/b/product", true)]
    [InlineData("https://www.payhip.com/b/product?ref=agent", true)]
    [InlineData("https://paid.smartcedidigital.com/b/product", true)]
    [InlineData("https://payhip.com.example.invalid/b/product", false)]
    [InlineData("https://publish.example.invalid@payhip.com/b/product", false)]
    [InlineData("https://payhip.com:9443/b/product", false)]
    [InlineData("http://payhip.com/b/product", false)]
    public void CheckoutAllowsOnlyConfiguredHttpsPayhipHosts(string value, bool expected)
    {
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Payhip:AllowedHosts:0"] = "paid.smartcedidigital.com"
        }).Build();
        Assert.Equal(expected, new PayhipUrls(config).IsAllowed(value));
    }

    [Theory]
    [InlineData("/products/semester-tracker-cgpa", true)]
    [InlineData("https://smartcedidigital.com/products/semester-tracker-cgpa", true)]
    [InlineData("//bad.example.invalid/products/semester-tracker-cgpa", false)]
    [InlineData("https://bad.example.invalid/products/semester-tracker-cgpa", false)]
    [InlineData("/affiliate/checkout/semester-tracker-cgpa", false)]
    [InlineData("/ref/AF001", false)]
    public void ReferralRedirectStaysOnStoreProductPages(string value, bool expected) =>
        Assert.Equal(expected, ReferralEndpoints.TryProductDestination(value, "https://smartcedidigital.com", out _));
}
