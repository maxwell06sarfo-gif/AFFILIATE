using System.Security.Claims;
using Affiliate.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace Affiliate.Api;

internal static class CollaborationEndpoints
{
    public static void MapCollaborationEndpoints(this WebApplication app)
    {
        var agent = app.MapGroup("/api/agent/resources").RequireAuthorization("approved-agent").RequireRateLimiting("affiliate");
        agent.MapGet("/{kind}", ListForAgent);
        agent.MapPost("/{kind}", CreateForAgent);
        agent.MapPut("/{kind}/{id:guid}", SetTaskStatus);

        var admin = app.MapGroup("/api/admin/resources").RequireAuthorization("admin").RequireRateLimiting("affiliate");
        admin.MapGet("/{kind}", ListForAdmin);
        admin.MapPost("/message", SendAdminMessage);
        admin.MapPut("/content/{id:guid}", ReviewContent);
    }

    private static async Task<IResult> ListForAgent(string kind, ClaimsPrincipal user, AffiliateDbContext db,
        CancellationToken cancellation, int offset = 0)
    {
        if (!AgentKind(kind) || offset is < 0 or > 20_000)
            return Results.BadRequest();

        var agentId = Subject(user);
        var items = await db.HubResources.AsNoTracking()
            .Where(x => x.AgentId == agentId && x.Kind == kind)
            .OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id)
            .Skip(offset).Take(100).ToListAsync(cancellation);
        return Results.Ok(items.Select(item => PublicItem(item)));
    }

    private static async Task<IResult> CreateForAgent(string kind, ResourceInput input, ClaimsPrincipal user,
        AffiliateDbContext db, CancellationToken cancellation)
    {
        if (!AgentKind(kind) || !Valid(input.Title, input.Body, TaskKind(kind)))
            return Results.Problem("Enter a title and valid text for this item.", statusCode: 400);

        return await Store(db, Subject(user), kind, input.Title!, input.Body, false, cancellation);
    }

    private static async Task<IResult> SetTaskStatus(string kind, Guid id, ResourceStatus input,
        ClaimsPrincipal user, AffiliateDbContext db, CancellationToken cancellation)
    {
        if (!TaskKind(kind) || input.Status is not ("open" or "done"))
            return Results.BadRequest();

        var agentId = Subject(user);
        var changed = await db.HubResources.Where(x => x.Id == id && x.Kind == kind && x.AgentId == agentId)
            .ExecuteUpdateAsync(row => row.SetProperty(x => x.Status, input.Status)
                .SetProperty(x => x.UpdatedAt, DateTimeOffset.UtcNow), cancellation);
        return changed == 1 ? Results.NoContent() : Results.NotFound();
    }

    private static async Task<IResult> ListForAdmin(string kind, AffiliateDbContext db, CancellationToken cancellation,
        Guid? agentId = null, int offset = 0)
    {
        if (kind is not ("message" or "content") || offset is < 0 or > 20_000)
            return Results.BadRequest();

        var rows = await (from item in db.HubResources.AsNoTracking()
                          join agent in db.AgentProfiles.AsNoTracking() on item.AgentId equals agent.Id
                          where item.Kind == kind && (agentId == null || item.AgentId == agentId)
                          orderby item.CreatedAt descending, item.Id
                          select new { Item = item, AgentName = agent.DisplayName })
            .Skip(offset).Take(100).ToListAsync(cancellation);
        return Results.Ok(rows.Select(row => PublicItem(row.Item, row.AgentName)));
    }

    private static async Task<IResult> SendAdminMessage(ResourceInput input, AffiliateDbContext db, CancellationToken cancellation)
    {
        if (input.AgentId is not { } agentId || !Valid(input.Title, input.Body, false))
            return Results.Problem("Choose an agent and enter a subject and message.", statusCode: 400);

        var approved = await db.AgentProfiles.AnyAsync(agent => agent.Id == agentId && agent.Status == "approved", cancellation);
        if (!approved)
            return Results.NotFound();
        return await Store(db, agentId, "message", input.Title!, input.Body, true, cancellation);
    }

    private static async Task<IResult> ReviewContent(Guid id, ResourceStatus input, AffiliateDbContext db,
        CancellationToken cancellation)
    {
        if (input.Status is not ("approved" or "changes-requested"))
            return Results.BadRequest();

        var changed = await db.HubResources.Where(item => item.Id == id && item.Kind == "content")
            .ExecuteUpdateAsync(row => row.SetProperty(x => x.Status, input.Status)
                .SetProperty(x => x.UpdatedAt, DateTimeOffset.UtcNow), cancellation);
        return changed == 1 ? Results.NoContent() : Results.NotFound();
    }

    private static async Task<IResult> Store(AffiliateDbContext db, Guid agentId, string kind, string title,
        string? body, bool isAdmin, CancellationToken cancellation)
    {
        var now = DateTimeOffset.UtcNow;
        var item = new HubResource
        {
            Id = Guid.NewGuid(),
            AgentId = agentId,
            Kind = kind,
            Title = title.Trim(),
            Body = body?.Trim() ?? "",
            Status = kind == "content" ? "submitted" : kind == "message" ? "sent" : "open",
            IsAdmin = isAdmin,
            CreatedAt = now,
            UpdatedAt = now
        };
        db.HubResources.Add(item);
        await db.SaveChangesAsync(cancellation);
        return Results.Json(PublicItem(item), statusCode: 201);
    }

    private static object PublicItem(HubResource item, string? agentName = null) =>
        new { item.Id, item.AgentId, AgentName = agentName, item.Kind, item.Title, item.Body, item.Status, item.IsAdmin, item.CreatedAt };

    private static Guid Subject(ClaimsPrincipal user) => Guid.Parse(user.FindFirstValue("sub")!);
    private static bool TaskKind(string kind) => kind is "plan" or "followup";
    private static bool AgentKind(string kind) => TaskKind(kind) || kind is "content" or "message";

    private static bool Valid(string? title, string? body, bool optionalBody) =>
        title?.Trim() is { Length: > 0 and <= 160 }
        && (body?.Trim().Length ?? 0) <= 2000
        && (optionalBody || !string.IsNullOrWhiteSpace(body));

    private sealed record ResourceInput(string? Title, string? Body, Guid? AgentId);
    private sealed record ResourceStatus(string Status);
}

