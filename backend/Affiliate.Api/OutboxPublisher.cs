using System.Text;
using Affiliate.Api.Data;
using Microsoft.EntityFrameworkCore;
using RabbitMQ.Client;

namespace Affiliate.Api;

internal sealed class OutboxPublisher(IServiceScopeFactory scopeFactory, IConfiguration configuration,
    ILogger<OutboxPublisher> logger) : BackgroundService
{
    private const string EventsQueue = "smart-cedi.affiliate-events.v1";
    private IConnection? _connection;
    private IChannel? _channel;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (configuration["RabbitMq:Url"] is not { Length: > 0 } address)
        {
            logger.LogWarning("RabbitMQ is disabled. Payment events will remain in the database outbox.");
            return;
        }

        var factory = new ConnectionFactory
        {
            Uri = new Uri(address),
            ClientProvidedName = "affiliate-outbox",
            AutomaticRecoveryEnabled = false,
            RequestedConnectionTimeout = TimeSpan.FromSeconds(5)
        };

        try
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    var batch = await ClaimAsync(stoppingToken);
                    if (batch.Count == 0)
                    {
                        await Task.Delay(TimeSpan.FromSeconds(2), stoppingToken);
                        continue;
                    }

                    foreach (var message in batch)
                    {
                        try
                        {
                            using var deadline = CancellationTokenSource.CreateLinkedTokenSource(stoppingToken);
                            deadline.CancelAfter(TimeSpan.FromSeconds(5));
                            var channel = await GetChannelAsync(factory, deadline.Token);
                            var properties = new BasicProperties
                            {
                                MessageId = message.Id.ToString("N"),
                                Type = message.Type,
                                ContentType = "application/json",
                                Persistent = true
                            };
                            await channel.BasicPublishAsync(exchange: "", routingKey: EventsQueue, mandatory: true,
                                basicProperties: properties, body: Encoding.UTF8.GetBytes(message.Payload),
                                cancellationToken: deadline.Token);
                        }
                        catch (Exception error) when (!stoppingToken.IsCancellationRequested)
                        {
                            logger.LogWarning("RabbitMQ publication failed ({ErrorType}). The outbox will retry.",
                                error.GetType().Name);
                            await DisconnectAsync();
                            await CompleteAsync(message, published: false, stoppingToken);
                            await Task.Delay(TimeSpan.FromSeconds(2), stoppingToken);
                            break;
                        }
                        await CompleteAsync(message, published: true, stoppingToken);
                    }
                }
                catch (Exception error) when (!stoppingToken.IsCancellationRequested)
                {
                    logger.LogWarning("Outbox database operation failed ({ErrorType}); leases will expire.", error.GetType().Name);
                    await Task.Delay(TimeSpan.FromSeconds(5), stoppingToken);
                }
            }
        }
        finally
        {
            await DisconnectAsync();
        }
    }

    private async Task<List<OutboxMessage>> ClaimAsync(CancellationToken token)
    {
        await using var scope = scopeFactory.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AffiliateDbContext>();
        await using var transaction = await db.Database.BeginTransactionAsync(token);
        var batch = await db.OutboxMessages.FromSql($"""
            SELECT * FROM affiliate.outbox_messages
            WHERE published_at IS NULL AND available_at <= now()
                AND type IN ('commission.reviewed.v1', 'payout.recorded.v1')
                AND (lease_until IS NULL OR lease_until <= now())
            ORDER BY available_at, id
            LIMIT 8
            FOR UPDATE SKIP LOCKED
            """).ToListAsync(token);
        var leaseId = Guid.NewGuid();
        var leaseUntil = DateTimeOffset.UtcNow.AddMinutes(2);
        foreach (var message in batch)
        {
            message.LeaseId = leaseId;
            message.LeaseUntil = leaseUntil;
            message.Attempts = Math.Min(message.Attempts, 1_000_000) + 1;
        }
        await db.SaveChangesAsync(token);
        await transaction.CommitAsync(token);
        return batch;
    }

    private async Task CompleteAsync(OutboxMessage message, bool published, CancellationToken token)
    {
        await using var scope = scopeFactory.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AffiliateDbContext>();
        var now = DateTimeOffset.UtcNow;
        var retryAt = now.AddSeconds(Math.Min(300, Math.Pow(2, Math.Min(message.Attempts, 9)))
            + Random.Shared.NextDouble() * 2);
        await db.OutboxMessages.Where(x => x.Id == message.Id && x.LeaseId == message.LeaseId
                && x.PublishedAt == null)
            .ExecuteUpdateAsync(set => set
                .SetProperty(x => x.LeaseId, (Guid?)null)
                .SetProperty(x => x.LeaseUntil, (DateTimeOffset?)null)
                .SetProperty(x => x.PublishedAt, published ? now : (DateTimeOffset?)null)
                .SetProperty(x => x.AvailableAt, published ? message.AvailableAt : retryAt)
                .SetProperty(x => x.LastError, published ? null : "Broker publication failed."), token);
    }

    private async Task<IChannel> GetChannelAsync(ConnectionFactory factory, CancellationToken token)
    {
        if (_channel is { IsOpen: true })
            return _channel;
        await DisconnectAsync();
        _connection = await factory.CreateConnectionAsync(token);
        _channel = await _connection.CreateChannelAsync(new CreateChannelOptions(
            publisherConfirmationsEnabled: true, publisherConfirmationTrackingEnabled: true), token);
        await _channel.QueueDeclareAsync(EventsQueue, durable: true, exclusive: false, autoDelete: false,
            arguments: new Dictionary<string, object?>
            {
                ["x-queue-type"] = "quorum",
                ["x-max-length"] = 100_000,
                ["x-overflow"] = "reject-publish"
            }, cancellationToken: token);
        return _channel;
    }

    private async Task DisconnectAsync()
    {
        var channel = _channel;
        var connection = _connection;
        _channel = null;
        _connection = null;
        await DisposeBrokerResourceAsync(channel);
        await DisposeBrokerResourceAsync(connection);
    }

    private async Task DisposeBrokerResourceAsync(IAsyncDisposable? resource)
    {
        if (resource is null)
            return;
        try
        {
            await resource.DisposeAsync();
        }
        catch (Exception error)
        {
            logger.LogDebug("RabbitMQ shutdown reported {ErrorType}.", error.GetType().Name);
        }
    }
}
