using System.Security.Claims;
using System.Threading.RateLimiting;
using Affiliate.Api;
using Affiliate.Api.Data;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var migrate = args.Contains("--migrate");
var builder = WebApplication.CreateBuilder(args.Where(arg => arg != "--migrate").ToArray());
var config = builder.Configuration;
if (migrate)
{
    var migrationConnection = config.GetConnectionString("Migration") ?? config.GetConnectionString("Affiliate")
        ?? throw new InvalidOperationException("Configure the Migration connection string.");
    var options = new DbContextOptionsBuilder<AffiliateDbContext>().UseNpgsql(migrationConnection,
        provider => provider.MigrationsHistoryTable("__EFMigrationsHistory", "affiliate")).Options;
    await using var db = new AffiliateDbContext(options);
    await db.Database.MigrateAsync();
    return;
}

var connection = config.GetConnectionString("Affiliate")
    ?? throw new InvalidOperationException("Configure the Affiliate connection string.");
var supabase = RequiredOrigin("Supabase:Url", builder.Environment.IsDevelopment());
var allowLocalFrontend = builder.Environment.IsDevelopment();
var frontend = RequiredOrigin("Frontend:Url", allowLocalFrontend);
var frontendOrigins = config.GetSection("Frontend:AdditionalOrigins").GetChildren()
    .Select(origin => RequiredOrigin(origin.Path, allowLocalFrontend))
    .Prepend(frontend)
    .Distinct(StringComparer.OrdinalIgnoreCase)
    .ToArray();
var publicApi = RequiredOrigin("PublicApi:Url", builder.Environment.IsDevelopment());
var store = RequiredOrigin("Store:Url", builder.Environment.IsDevelopment(), "https://smartcedidigital.com");
var adminIds = new HashSet<Guid>();
foreach (var entry in config.GetSection("Admin:UserIds").GetChildren())
{
    if (string.IsNullOrWhiteSpace(entry.Value))
        continue;
    if (!Guid.TryParse(entry.Value, out var id) || id == Guid.Empty)
        throw new InvalidOperationException("Every Admin:UserIds entry must be a Supabase user UUID.");
    adminIds.Add(id);
}
const string currency = "GHS";
if (config["RabbitMq:Url"] is { Length: > 0 } rabbitUrl
    && (!Uri.TryCreate(rabbitUrl, UriKind.Absolute, out var rabbitUri)
        || (rabbitUri.Scheme != "amqps" && (!builder.Environment.IsDevelopment() || rabbitUri.Scheme != "amqp"))))
    throw new InvalidOperationException("Configure RabbitMq:Url with an AMQPS connection URL.");

builder.WebHost.ConfigureKestrel(options =>
{
    options.AddServerHeader = false;
    options.Limits.MaxRequestBodySize = 128 * 1024;
});
builder.Services.AddProblemDetails();
builder.Services.AddDbContextPool<AffiliateDbContext>(options => options.UseNpgsql(connection, provider =>
    provider.CommandTimeout(5).MigrationsHistoryTable("__EFMigrationsHistory", "affiliate")));
builder.Services.AddSingleton(new AppSettings(frontend, publicApi, currency, store));
builder.Services.AddSingleton(new PayhipUrls(config));
builder.Services.AddSingleton<OfferCache>();
builder.Services.AddScoped<IAuthorizationHandler, ApprovedAgentHandler>();
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(options =>
{
    var issuer = $"{supabase}/auth/v1";
    options.ConfigurationManager = new SupabaseSigningKeys(issuer);
    options.MapInboundClaims = false;
    options.IncludeErrorDetails = false;
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidIssuer = issuer,
        ValidAudience = "authenticated",
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateIssuerSigningKey = true,
        RequireSignedTokens = true,
        RequireExpirationTime = true,
        ValidateLifetime = true,
        ClockSkew = TimeSpan.FromSeconds(30),
        ValidAlgorithms = [SecurityAlgorithms.EcdsaSha256, SecurityAlgorithms.RsaSha256]
    };
});
builder.Services.AddAuthorizationBuilder()
    .AddPolicy("affiliate", policy => policy.RequireAuthenticatedUser().RequireClaim("role", "authenticated")
        .RequireAssertion(context => IsRegisteredUser(context.User, out _)))
    .AddPolicy("approved-agent", policy => policy.RequireAuthenticatedUser().RequireClaim("role", "authenticated")
        .RequireAssertion(context => IsRegisteredUser(context.User, out _)).AddRequirements(new ApprovedAgentRequirement()))
    .AddPolicy("admin", policy => policy.RequireAuthenticatedUser().RequireClaim("role", "authenticated")
        .RequireAssertion(context => IsRegisteredUser(context.User, out var id) && adminIds.Contains(id)));
builder.Services.AddCors(options => options.AddDefaultPolicy(policy => policy.WithOrigins(frontendOrigins)
    .WithMethods("GET", "POST", "PUT", "DELETE").WithHeaders("authorization", "content-type")));
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.ForwardLimit = 1;
});
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
        context.Request.Path.StartsWithSegments("/health")
            ? RateLimitPartition.GetNoLimiter("health")
            : RateLimitPartition.GetConcurrencyLimiter("requests", _ => new ConcurrencyLimiterOptions
            {
                PermitLimit = 48
            }));
    options.AddPolicy("affiliate", context => RateLimitPartition.GetFixedWindowLimiter(
        context.User.FindFirstValue("sub") ?? "anonymous",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 120, Window = TimeSpan.FromMinutes(1) }));
});
builder.Services.AddHealthChecks().AddCheck<DatabaseReadiness>("postgres");
builder.Services.AddHostedService<OutboxPublisher>();

var app = builder.Build();
app.UseForwardedHeaders();
app.UseExceptionHandler(new ExceptionHandlerOptions
{
    StatusCodeSelector = error => error is BadHttpRequestException badRequest ? badRequest.StatusCode : 500
});
app.Use(async (context, next) =>
{
    context.Response.Headers.XContentTypeOptions = "nosniff";
    context.Response.Headers["Referrer-Policy"] = "no-referrer";
    context.Response.Headers.CacheControl = "no-store";
    await next();
});
app.UseCors();
app.UseAuthentication();
app.UseRateLimiter();
app.UseAuthorization();
app.MapHealthChecks("/health/live", new HealthCheckOptions { Predicate = _ => false });
app.MapHealthChecks("/health/ready");
app.MapAffiliateEndpoints();
app.MapAgentEndpoints();
app.MapReferralEndpoints();
app.MapPublicCatalogEndpoints();
app.MapReconciliationEndpoints();
app.MapPayhipInbox();
app.MapCollaborationEndpoints();
app.MapAdminEndpoints();
app.MapProductImages();
await app.RunAsync();

string RequiredOrigin(string key, bool allowLocalHttp, string? fallback = null)
{
    if (Uri.TryCreate(string.IsNullOrWhiteSpace(config[key]) ? fallback : config[key], UriKind.Absolute, out var uri)
        && (uri.Scheme == "https" || allowLocalHttp && uri.Scheme == "http" && uri.IsLoopback)
        && uri.PathAndQuery == "/" && uri.Fragment.Length == 0 && uri.UserInfo.Length == 0)
        return uri.GetLeftPart(UriPartial.Authority);

    throw new InvalidOperationException($"Configure {key} as an HTTPS origin.");
}

static bool IsRegisteredUser(ClaimsPrincipal user, out Guid id) =>
    Guid.TryParse(user.FindFirstValue("sub"), out id) && id != Guid.Empty
    && !string.Equals(user.FindFirstValue("is_anonymous"), "true", StringComparison.OrdinalIgnoreCase);

