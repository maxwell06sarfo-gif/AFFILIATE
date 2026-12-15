using System.Buffers.Binary;
using Affiliate.Api.Data;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.EntityFrameworkCore;

namespace Affiliate.Api;

internal static class ProductImages
{
    private const int MaximumPhotoBytes = 2 * 1024 * 1024;
    private const int MaximumUploadBytes = MaximumPhotoBytes + 128 * 1024;

    internal static void MapProductImages(this WebApplication app)
    {
        app.MapPost("/api/admin/images", Upload).RequireAuthorization("admin").RequireRateLimiting("affiliate");
        app.MapGet("/api/product-images/{id:guid}", Download);
    }

    internal static string? Url(Guid? id, AppSettings settings) =>
        id is { } photoId ? $"{settings.ApiOrigin}/api/product-images/{photoId:D}" : null;

    private static async Task<IResult> Upload(HttpContext context, AffiliateDbContext db, AppSettings settings,
        CancellationToken token)
    {
        if (context.Request.ContentLength > MaximumUploadBytes)
            return Results.StatusCode(StatusCodes.Status413PayloadTooLarge);
        if (!context.Request.HasFormContentType
            || !(context.Request.ContentType?.StartsWith("multipart/form-data;", StringComparison.OrdinalIgnoreCase) ?? false))
            return Results.StatusCode(StatusCodes.Status415UnsupportedMediaType);
        if (context.Features.Get<IHttpMaxRequestBodySizeFeature>() is { IsReadOnly: false } limit)
            limit.MaxRequestBodySize = MaximumUploadBytes;
        context.Features.Set<IFormFeature>(new FormFeature(context.Request, new FormOptions
        {
            MultipartBodyLengthLimit = MaximumUploadBytes,
            ValueCountLimit = 2
        }));

        IFormCollection form;
        try
        {
            form = await context.Request.ReadFormAsync(token);
        }
        catch (BadHttpRequestException error) when (error.StatusCode == StatusCodes.Status413PayloadTooLarge)
        {
            return Results.StatusCode(StatusCodes.Status413PayloadTooLarge);
        }
        catch (InvalidDataException)
        {
            return Results.BadRequest(new { error = "Upload a single photo of up to 2 MiB." });
        }
        if (form.Files.Count != 1 || form.Files.GetFile("photo") is not { Length: > 0 } file)
            return Results.BadRequest(new { error = "Attach a photo in the photo field." });
        if (file.Length > MaximumPhotoBytes)
            return Results.StatusCode(StatusCodes.Status413PayloadTooLarge);

        var content = new byte[(int)file.Length];
        await using (var stream = file.OpenReadStream())
            await stream.ReadExactlyAsync(content, token);

        var imageType = DetectImage(content);
        if (imageType is null)
            return Results.Json(new { error = "Use a JPEG, PNG or WebP photo up to 2 MiB and 6000 pixels per side." },
                statusCode: StatusCodes.Status415UnsupportedMediaType);

        var image = new ProductImage
        {
            Id = Guid.NewGuid(),
            Content = content,
            ContentType = imageType,
            CreatedAt = DateTimeOffset.UtcNow
        };
        db.ProductImages.Add(image);
        await db.SaveChangesAsync(token);
        var url = Url(image.Id, settings);
        return Results.Created(url, new { image.Id, url });
    }

    private static async Task<IResult> Download(Guid id, HttpContext context, AffiliateDbContext db,
        CancellationToken token)
    {
        var image = await db.ProductImages.AsNoTracking().Where(photo =>
                photo.Id == id && db.Programs.Any(program => program.IsActive && program.DeletedAt == null && program.Currency == "GHS"
                    && program.Slug != null && program.PhotoId == photo.Id))
            .Select(photo => new { photo.Content, photo.ContentType })
            .SingleOrDefaultAsync(token);
        if (image is null)
            return Results.NotFound();

        context.Response.Headers.CacheControl = "no-cache";
        context.Response.Headers["X-Content-Type-Options"] = "nosniff";
        return Results.Bytes(image.Content, image.ContentType);
    }

    private static string? DetectImage(ReadOnlySpan<byte> content)
    {
        if (content.Length >= 45 && content[..8].SequenceEqual(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 })
            && BinaryPrimitives.ReadUInt32BigEndian(content[8..12]) == 13 && content[12..16].SequenceEqual("IHDR"u8)
            && BinaryPrimitives.ReadUInt32BigEndian(content[^12..^8]) == 0 && content[^8..^4].SequenceEqual("IEND"u8)
            && ValidDimensions(BinaryPrimitives.ReadUInt32BigEndian(content[16..20]),
                BinaryPrimitives.ReadUInt32BigEndian(content[20..24])))
            return "image/png";

        if (content.Length >= 30 && content[..4].SequenceEqual("RIFF"u8)
            && BinaryPrimitives.ReadUInt32LittleEndian(content[4..8]) == content.Length - 8
            && content[8..12].SequenceEqual("WEBP"u8) && ValidWebpHeader(content))
            return "image/webp";

        if (content.Length >= 14 && content[0] == 0xff && content[1] == 0xd8
            && content[^2] == 0xff && content[^1] == 0xd9 && ValidJpegHeader(content))
            return "image/jpeg";

        return null;
    }

    private static bool ValidWebpHeader(ReadOnlySpan<byte> content)
    {
        var format = content[12..16];
        var chunkSize = BinaryPrimitives.ReadUInt32LittleEndian(content[16..20]);
        if (chunkSize > content.Length - 20)
            return false;

        if (format.SequenceEqual("VP8X"u8) && chunkSize == 10)
        {
            const int animationFlag = 2;
            var width = 1u + content[24] + ((uint)content[25] << 8) + ((uint)content[26] << 16);
            var height = 1u + content[27] + ((uint)content[28] << 8) + ((uint)content[29] << 16);
            return (content[20] & animationFlag) == 0 && ValidDimensions(width, height);
        }
        if (format.SequenceEqual("VP8L"u8) && chunkSize >= 5 && content[20] == 0x2f)
        {
            var dimensions = BinaryPrimitives.ReadUInt32LittleEndian(content[21..25]);
            return (dimensions >> 29) == 0 && ValidDimensions((dimensions & 0x3fff) + 1,
                ((dimensions >> 14) & 0x3fff) + 1);
        }
        if (format.SequenceEqual("VP8 "u8) && chunkSize >= 10 && (content[20] & 1) == 0
            && content[23] == 0x9d && content[24] == 0x01 && content[25] == 0x2a)
        {
            return ValidDimensions((uint)BinaryPrimitives.ReadUInt16LittleEndian(content[26..28]) & 0x3fff,
                (uint)BinaryPrimitives.ReadUInt16LittleEndian(content[28..30]) & 0x3fff);
        }
        return false;
    }

    private static bool ValidJpegHeader(ReadOnlySpan<byte> content)
    {
        var offset = 2;
        while (offset + 3 < content.Length && content[offset++] == 0xff)
        {
            while (offset < content.Length && content[offset] == 0xff)
                offset++;
            if (offset + 2 >= content.Length)
                return false;
            var marker = content[offset++];
            var segmentSize = BinaryPrimitives.ReadUInt16BigEndian(content.Slice(offset, 2));
            if (segmentSize < 2 || offset + segmentSize > content.Length || marker is 0xda or 0xd9)
                return false;

            if (marker is >= 0xc0 and <= 0xcf and not (0xc4 or 0xc8 or 0xcc))
                return segmentSize >= 8 && ValidDimensions(
                    BinaryPrimitives.ReadUInt16BigEndian(content.Slice(offset + 5, 2)),
                    BinaryPrimitives.ReadUInt16BigEndian(content.Slice(offset + 3, 2)));
            offset += segmentSize;
        }
        return false;
    }

    private static bool ValidDimensions(uint width, uint height) =>
        width is > 0 and <= 6000 && height is > 0 and <= 6000 && width * height <= 24_000_000;
}
