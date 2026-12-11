using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Affiliate.Api.Data;

internal sealed class AffiliateDesignTimeDbContextFactory : IDesignTimeDbContextFactory<AffiliateDbContext>
{
    public AffiliateDbContext CreateDbContext(string[] args)
    {
        var connectionString = Environment.GetEnvironmentVariable("ConnectionStrings__Migration")
            ?? Environment.GetEnvironmentVariable("ConnectionStrings__Affiliate")
            ?? "Host=localhost;Database=affiliate;Username=postgres";

        return new AffiliateDbContext(new DbContextOptionsBuilder<AffiliateDbContext>()
            .UseNpgsql(connectionString, postgres => postgres.MigrationsHistoryTable("__EFMigrationsHistory", "affiliate"))
            .Options);
    }
}
