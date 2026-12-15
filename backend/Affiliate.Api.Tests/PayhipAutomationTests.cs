using Xunit;

namespace Affiliate.Api.Tests;

public sealed class PayhipAutomationTests
{
    [Theory]
    [InlineData("https://payhip.com/b/ItemA/abc123", true)]
    [InlineData("https://www.payhip.com/b/ItemA/abc123/", true)]
    [InlineData("https://payhip.com/b/ItemA?affiliate=abc123", false)]
    [InlineData("https://payhip.com.example.org/b/ItemA/abc123", false)]
    [InlineData("https://payhip.com/b/ItemA/abc%2F123", false)]
    public void AcceptsOnlyCanonicalAffiliateProductLinks(string url, bool expected)
    {
        Assert.Equal(expected, PayhipAutomation.TryAffiliate(url, out var product, out var key));
        if (expected)
        {
            Assert.Equal("ItemA", product);
            Assert.Equal("abc123", key);
        }
    }

    [Fact]
    public void DerivesForEligibleProductsButPrefersManualOverride()
    {
        const string product = "https://payhip.com/b/NewItem";
        const string manual = "https://payhip.com/b/NewItem/manualPartner";
        Assert.Equal("https://payhip.com/b/NewItem/agent123", PayhipAutomation.Resolve(null, product, true, "agent123"));
        Assert.Equal(manual, PayhipAutomation.Resolve(manual, product, true, "agent123"));
        Assert.Null(PayhipAutomation.Resolve(null, product, false, "agent123"));
        Assert.Null(PayhipAutomation.Resolve(null, product, true, null));
    }
}
