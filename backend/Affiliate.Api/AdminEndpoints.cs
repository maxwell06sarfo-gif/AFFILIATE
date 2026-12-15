using Affiliate.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace Affiliate.Api;

internal static class AdminEndpoints
{
    public static void MapAdminEndpoints(this WebApplication app)
    {
        var admin = app.MapGroup("/api/admin").RequireAuthorization("admin").RequireRateLimiting("affiliate");
        admin.MapGet("/access", () => Results.Ok(new { IsAdmin = true }));
        admin.MapGet("/programs", List);
        admin.MapPost("/programs", Create);
        admin.MapPut("/programs/{id:guid}", Update);
        admin.MapDelete("/programs/{id:guid}", Delete);
    }

    private static async Task<IResult> List(AffiliateDbContext db, AppSettings settings, CancellationToken token,
        int offset = 0)
    {
        if (offset is < 0 or > 100_000)
            return Results.BadRequest();
        var programs = await db.Programs.AsNoTracking().Where(x => x.Currency == settings.Currency && x.DeletedAt == null)
            .OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id)
            .Skip(offset).Take(200).ToArrayAsync(token);
        return Results.Ok(programs.Select(program => Format(program, settings)));
    }

    private static async Task<IResult> Create(ProductInput input, AffiliateDbContext db, AppSettings settings,
        OfferCache cache, PayhipUrls urls, CancellationToken token)
    {
        var error = await Validate(input, db, settings, urls, token);
        if (error is not null)
            return error;
        var program = new AffiliateProgram { Id = Guid.NewGuid(), CreatedAt = DateTimeOffset.UtcNow,
            Currency = settings.Currency };
        Apply(program, input);
        await using var transaction = await db.Database.BeginTransactionAsync(token);
        await PayhipAutomation.LockAsync(db, token);
        db.Programs.Add(program);
        try { await db.SaveChangesAsync(token); }
        catch (DbUpdateException conflict) when (AgentEndpoints.UniqueViolation(conflict))
        { return Results.Problem("This product slug is in use.", statusCode: 409); }
        if (program.PayhipAutoEligible && program.IsActive)
            await PayhipAutomation.EnsureLinksAsync(db, null, program.Id, token);
        await transaction.CommitAsync(token);
        cache.Invalidate();
        return Results.Json(Format(program, settings), statusCode: 201);
    }

    private static async Task<IResult> Update(Guid id, ProductInput input, AffiliateDbContext db, AppSettings settings,
        OfferCache cache, PayhipUrls urls, CancellationToken token)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(token);
        await PayhipAutomation.LockAsync(db, token);
        var program = await db.Programs.FindAsync([id], token);
        if (program is null || program.Currency != settings.Currency || program.DeletedAt.HasValue)
            return Results.NotFound();
        var error = await Validate(input, db, settings, urls, token);
        if (error is not null)
            return error;
        if ((input.PayhipAutoEligible ?? program.PayhipAutoEligible) && !PayhipAutomation.TryProduct(input.PayhipProductUrl?.Trim(), out _))
            return Results.Problem("Automatic mapping requires a Payhip product URL in the form https://payhip.com/b/PRODUCT.", statusCode: 400);
        Apply(program, input);
        try { await db.SaveChangesAsync(token); }
        catch (DbUpdateConcurrencyException) { return Results.NotFound(); }
        catch (DbUpdateException conflict) when (AgentEndpoints.UniqueViolation(conflict))
        { return Results.Problem("This product slug is in use.", statusCode: 409); }
        if (program.PayhipAutoEligible && program.IsActive)
            await PayhipAutomation.EnsureLinksAsync(db, null, program.Id, token);
        await transaction.CommitAsync(token);
        cache.Invalidate();
        return Results.Ok(Format(program, settings));
    }

    private static async Task<IResult> Delete(Guid id, AffiliateDbContext db, OfferCache cache, AppSettings settings,
        CancellationToken token)
    {
        var product = db.Programs.Where(x => x.Id == id && x.Currency == settings.Currency);
        var now = DateTimeOffset.UtcNow;
        var updated = await product.Where(x => x.DeletedAt == null)
            .ExecuteUpdateAsync(set => set.SetProperty(x => x.IsActive, false).SetProperty(x => x.DeletedAt, now), token);
        if (updated == 0 && !await product.AnyAsync(token))
            return Results.NotFound();
        cache.Invalidate();
        return Results.NoContent();
    }

    private static async Task<IResult?> Validate(ProductInput input, AffiliateDbContext db, AppSettings settings,
        PayhipUrls urls, CancellationToken token)
    {
        if (input.Name?.Trim() is not { Length: > 0 and <= 160 }
            || input.Description?.Trim() is not { Length: > 0 and <= 2000 }
            || input.PriceMinor is <= 0 or > 1_000_000_000_000)
            return Results.Problem("Enter a name, a description, and a positive price in Ghana cedis.",
                statusCode: 400);

        if (!ReferralEndpoints.IsSlug(input.Slug?.Trim()))
            return Results.Problem("Enter a lowercase product slug with letters, numbers, or hyphens.", statusCode: 400);
        if (!ReferralEndpoints.TryProductDestination(input.DestinationUrl, settings.StoreOrigin, out _))
            return Results.Problem("Enter a product page URL on the Smart Cedi Digital store.", statusCode: 400);
        if (string.IsNullOrWhiteSpace(input.PayhipProductUrl) || !urls.IsAllowed(input.PayhipProductUrl.Trim()))
            return Results.Problem("Enter an HTTPS Payhip product URL.", statusCode: 400);
        if (input.PayhipAutoEligible == true && !PayhipAutomation.TryProduct(input.PayhipProductUrl.Trim(), out _))
            return Results.Problem("Automatic mapping requires a Payhip product URL in the form https://payhip.com/b/PRODUCT.", statusCode: 400);

        if (input.PhotoId is { } photoId && !await db.ProductImages.AnyAsync(x => x.Id == photoId, token))
            return Results.Problem("The uploaded photo was not found.", statusCode: 400);
        return null;
    }

    private static void Apply(AffiliateProgram program, ProductInput input)
    {
        program.Name = input.Name!.Trim();
        program.Description = input.Description!.Trim();
        program.DestinationUrl = input.DestinationUrl?.Trim() ?? "";
        program.PriceMinor = input.PriceMinor;
        program.Slug = input.Slug!.Trim();
        program.PayhipProductUrl = new Uri(input.PayhipProductUrl!.Trim()).AbsoluteUri;
        program.PayhipAutoEligible = input.PayhipAutoEligible ?? program.PayhipAutoEligible;
        program.IsActive = input.IsActive;
        program.PhotoId = input.PhotoId;
    }

    private static object Format(AffiliateProgram program, AppSettings settings) => new
    {
        program.Id,
        program.Name,
        program.Description,
        program.DestinationUrl,
        CommissionBasisPoints = program.CommissionBps,
        program.PriceMinor,
        program.Currency,
        program.IsActive,
        program.Slug,
        program.PayhipProductUrl,
        program.PayhipAutoEligible,
        program.PhotoId,
        PhotoUrl = ProductImages.Url(program.PhotoId, settings)
    };

    private sealed record ProductInput(string? Name, string? Description, string? DestinationUrl,
        long PriceMinor, bool IsActive, Guid? PhotoId, string? Slug, string? PayhipProductUrl, bool? PayhipAutoEligible);
}
