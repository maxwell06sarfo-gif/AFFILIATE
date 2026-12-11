using Microsoft.EntityFrameworkCore;

namespace Affiliate.Api.Data.Migrations;

internal static class InitialAffiliateModel
{
    internal static void Build(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema("affiliate")
            .HasAnnotation("ProductVersion", "10.0.10")
            .HasAnnotation("Relational:MaxIdentifierLength", 63);
        NpgsqlModelBuilderExtensions.UseIdentityByDefaultColumns(modelBuilder);

        modelBuilder.Entity("Affiliate.Api.Data.AffiliateProgram", entity =>
        {
            entity.Property<Guid>("Id")
                .ValueGeneratedOnAdd()
                .HasColumnType("uuid")
                .HasColumnName("id");

            entity.Property<string>("Name")
                .IsRequired()
                .HasMaxLength(160)
                .HasColumnType("character varying(160)")
                .HasColumnName("name");

            entity.Property<Guid?>("PhotoId")
                .HasColumnType("uuid")
                .HasColumnName("photo_id");

            entity.Property<string>("Description")
                .IsRequired()
                .HasMaxLength(2000)
                .HasColumnType("character varying(2000)")
                .HasColumnName("description");

            entity.Property<string>("DestinationUrl")
                .IsRequired()
                .HasMaxLength(2048)
                .HasColumnType("character varying(2048)")
                .HasColumnName("destination_url");

            entity.Property<string>("Currency")
                .IsRequired()
                .HasMaxLength(3)
                .HasColumnType("character varying(3)")
                .HasColumnName("currency");

            entity.Property<long>("PriceMinor")
                .HasColumnType("bigint")
                .HasColumnName("price_minor");

            entity.Property<int>("CommissionBps")
                .HasColumnType("integer")
                .HasColumnName("commission_bps");

            entity.Property<bool>("IsActive")
                .HasColumnType("boolean")
                .HasColumnName("is_active");

            entity.Property<DateTimeOffset>("CreatedAt")
                .HasColumnType("timestamp with time zone")
                .HasColumnName("created_at");

            entity.HasKey("Id");
            entity.HasIndex("CreatedAt", "Id").HasFilter("is_active");
            entity.HasIndex("PhotoId");

            entity.ToTable("programs", "affiliate", table =>
            {
                table.HasCheckConstraint("programs_price_positive", "price_minor > 0");
                table.HasCheckConstraint("programs_commission_bps_valid", "commission_bps between 0 and 10000");
                table.HasCheckConstraint("programs_currency_valid", "currency ~ '^[A-Z]{3}$'");
            });
        });

        modelBuilder.Entity("Affiliate.Api.Data.ProductImage", entity =>
        {
            entity.Property<Guid>("Id")
                .ValueGeneratedOnAdd()
                .HasColumnType("uuid")
                .HasColumnName("id");

            entity.Property<byte[]>("Content")
                .IsRequired()
                .HasColumnType("bytea")
                .HasColumnName("content");

            entity.Property<string>("ContentType")
                .IsRequired()
                .HasMaxLength(32)
                .HasColumnType("character varying(32)")
                .HasColumnName("content_type");

            entity.Property<DateTimeOffset>("CreatedAt")
                .HasColumnType("timestamp with time zone")
                .HasColumnName("created_at");

            entity.HasKey("Id");
            entity.HasIndex("CreatedAt");

            entity.ToTable("product_images", "affiliate", table =>
            {
                table.HasCheckConstraint("product_images_type_valid", "content_type in ('image/jpeg', 'image/png', 'image/webp')");
                table.HasCheckConstraint("product_images_size_valid", "octet_length(content) between 1 and 2097152");
            });
        });

        modelBuilder.Entity("Affiliate.Api.Data.AffiliateProgram", entity =>
        {
            entity.HasOne("Affiliate.Api.Data.ProductImage", "Photo").WithMany()
                .HasForeignKey("PhotoId").OnDelete(DeleteBehavior.Restrict);
            entity.Navigation("Photo");
        });

        modelBuilder.Entity("Affiliate.Api.Data.AffiliateLink", entity =>
        {
            entity.Property<Guid>("Id")
                .ValueGeneratedOnAdd()
                .HasColumnType("uuid")
                .HasColumnName("id");

            entity.Property<Guid>("ProgramId")
                .HasColumnType("uuid")
                .HasColumnName("program_id");

            entity.Property<Guid>("AffiliateId")
                .HasColumnType("uuid")
                .HasColumnName("affiliate_id");

            entity.Property<string>("Code")
                .IsRequired()
                .HasMaxLength(64)
                .HasColumnType("character varying(64)")
                .HasColumnName("code");

            entity.Property<DateTimeOffset>("CreatedAt")
                .HasColumnType("timestamp with time zone")
                .HasColumnName("created_at");

            entity.HasKey("Id");
            entity.HasIndex("Code").IsUnique();
            entity.HasIndex("ProgramId");
            entity.HasIndex("AffiliateId", "ProgramId").IsUnique();
            entity.HasIndex("AffiliateId", "CreatedAt", "Id");

            entity.ToTable("links", "affiliate");
        });

        modelBuilder.Entity("Affiliate.Api.Data.AffiliateClick", entity =>
        {
            entity.Property<Guid>("Id")
                .ValueGeneratedOnAdd()
                .HasColumnType("uuid")
                .HasColumnName("id");

            entity.Property<Guid>("LinkId")
                .HasColumnType("uuid")
                .HasColumnName("link_id");

            entity.Property<DateTimeOffset>("CreatedAt")
                .HasColumnType("timestamp with time zone")
                .HasColumnName("created_at");

            entity.HasKey("Id");
            entity.HasIndex("LinkId", "CreatedAt");

            entity.ToTable("clicks", "affiliate");
        });

        modelBuilder.Entity("Affiliate.Api.Data.Payment", entity =>
        {
            entity.Property<Guid>("Id")
                .ValueGeneratedOnAdd()
                .HasColumnType("uuid")
                .HasColumnName("id");

            entity.Property<Guid>("LinkId")
                .HasColumnType("uuid")
                .HasColumnName("link_id");

            entity.Property<string>("Reference")
                .IsRequired()
                .HasMaxLength(128)
                .HasColumnType("character varying(128)")
                .HasColumnName("reference");

            entity.Property<string>("Status")
                .IsRequired()
                .HasMaxLength(32)
                .HasColumnType("character varying(32)")
                .HasColumnName("status");

            entity.Property<string>("Currency")
                .IsRequired()
                .HasMaxLength(3)
                .HasColumnType("character varying(3)")
                .HasColumnName("currency");

            entity.Property<long>("AmountMinor")
                .HasColumnType("bigint")
                .HasColumnName("amount_minor");

            entity.Property<int>("CommissionBps")
                .HasColumnType("integer")
                .HasColumnName("commission_bps");

            entity.Property<DateTimeOffset>("CreatedAt")
                .HasColumnType("timestamp with time zone")
                .HasColumnName("created_at");

            entity.Property<DateTimeOffset?>("PaidAt")
                .HasColumnType("timestamp with time zone")
                .HasColumnName("paid_at");

            entity.HasKey("Id");
            entity.HasIndex("Reference").IsUnique();
            entity.HasIndex("LinkId", "Status", "CreatedAt");

            entity.ToTable("payments", "affiliate", table =>
            {
                table.HasCheckConstraint("payments_amount_positive", "amount_minor > 0");
                table.HasCheckConstraint("payments_commission_bps_valid", "commission_bps between 0 and 10000");
                table.HasCheckConstraint("payments_currency_valid", "currency ~ '^[A-Z]{3}$'");
            });
        });

        modelBuilder.Entity("Affiliate.Api.Data.Commission", entity =>
        {
            entity.Property<Guid>("Id")
                .ValueGeneratedOnAdd()
                .HasColumnType("uuid")
                .HasColumnName("id");

            entity.Property<Guid>("PaymentId")
                .HasColumnType("uuid")
                .HasColumnName("payment_id");

            entity.Property<Guid>("AffiliateId")
                .HasColumnType("uuid")
                .HasColumnName("affiliate_id");

            entity.Property<string>("Currency")
                .IsRequired()
                .HasMaxLength(3)
                .HasColumnType("character varying(3)")
                .HasColumnName("currency");

            entity.Property<long>("AmountMinor")
                .HasColumnType("bigint")
                .HasColumnName("amount_minor");

            entity.Property<DateTimeOffset>("CreatedAt")
                .HasColumnType("timestamp with time zone")
                .HasColumnName("created_at");

            entity.HasKey("Id");
            entity.HasIndex("PaymentId").IsUnique();
            entity.HasIndex("AffiliateId", "CreatedAt", "Id");

            entity.ToTable("commissions", "affiliate", table =>
            {
                table.HasCheckConstraint("commissions_amount_nonnegative", "amount_minor >= 0");
                table.HasCheckConstraint("commissions_currency_valid", "currency ~ '^[A-Z]{3}$'");
            });
        });

        modelBuilder.Entity("Affiliate.Api.Data.OutboxMessage", entity =>
        {
            entity.Property<Guid>("Id")
                .ValueGeneratedOnAdd()
                .HasColumnType("uuid")
                .HasColumnName("id");

            entity.Property<string>("Type")
                .IsRequired()
                .HasMaxLength(100)
                .HasColumnType("character varying(100)")
                .HasColumnName("type");

            entity.Property<string>("Payload")
                .IsRequired()
                .HasColumnType("jsonb")
                .HasColumnName("payload");

            entity.Property<DateTimeOffset>("CreatedAt")
                .HasColumnType("timestamp with time zone")
                .HasColumnName("created_at");

            entity.Property<DateTimeOffset>("AvailableAt")
                .HasColumnType("timestamp with time zone")
                .HasColumnName("available_at");

            entity.Property<DateTimeOffset?>("PublishedAt")
                .HasColumnType("timestamp with time zone")
                .HasColumnName("published_at");

            entity.Property<DateTimeOffset?>("LeaseUntil")
                .HasColumnType("timestamp with time zone")
                .HasColumnName("lease_until");

            entity.Property<Guid?>("LeaseId")
                .HasColumnType("uuid")
                .HasColumnName("lease_id");

            entity.Property<int>("Attempts")
                .HasColumnType("integer")
                .HasColumnName("attempts");

            entity.Property<string>("LastError")
                .HasMaxLength(400)
                .HasColumnType("character varying(400)")
                .HasColumnName("last_error");

            entity.HasKey("Id");
            entity.HasIndex("AvailableAt", "Id").HasFilter("published_at is null");
            entity.HasIndex("PublishedAt").HasFilter("published_at is not null");

            entity.ToTable("outbox_messages", "affiliate", table =>
            {
                table.HasCheckConstraint("outbox_attempts_nonnegative", "attempts >= 0");
                table.HasCheckConstraint("outbox_lease_complete", "(lease_id is null) = (lease_until is null)");
            });
        });

        modelBuilder.Entity("Affiliate.Api.Data.AffiliateLink", entity =>
        {
            entity.HasOne("Affiliate.Api.Data.AffiliateProgram", "Program").WithMany()
                .HasForeignKey("ProgramId").OnDelete(DeleteBehavior.Restrict).IsRequired();
            entity.Navigation("Program");
        });

        modelBuilder.Entity("Affiliate.Api.Data.AffiliateClick", entity =>
        {
            entity.HasOne("Affiliate.Api.Data.AffiliateLink", "Link").WithMany()
                .HasForeignKey("LinkId").OnDelete(DeleteBehavior.Restrict).IsRequired();
            entity.Navigation("Link");
        });

        modelBuilder.Entity("Affiliate.Api.Data.Payment", entity =>
        {
            entity.HasOne("Affiliate.Api.Data.AffiliateLink", "Link").WithMany()
                .HasForeignKey("LinkId").OnDelete(DeleteBehavior.Restrict).IsRequired();
            entity.Navigation("Link");
        });

        modelBuilder.Entity("Affiliate.Api.Data.Commission", entity =>
        {
            entity.HasOne("Affiliate.Api.Data.Payment", "Payment").WithMany()
                .HasForeignKey("PaymentId").OnDelete(DeleteBehavior.Restrict).IsRequired();
            entity.Navigation("Payment");
        });
    }
}
