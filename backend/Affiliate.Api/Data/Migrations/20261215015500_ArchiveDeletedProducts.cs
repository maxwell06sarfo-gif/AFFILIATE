using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Affiliate.Api.Data.Migrations;

public partial class ArchiveDeletedProducts : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<DateTimeOffset>(
            name: "deleted_at",
            schema: "affiliate",
            table: "programs",
            type: "timestamp with time zone",
            nullable: true);

        migrationBuilder.AddCheckConstraint(
            name: "programs_deleted_inactive",
            schema: "affiliate",
            table: "programs",
            sql: "deleted_at is null or not is_active");
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropCheckConstraint(
            name: "programs_deleted_inactive",
            schema: "affiliate",
            table: "programs");

        migrationBuilder.DropColumn(
            name: "deleted_at",
            schema: "affiliate",
            table: "programs");
    }
}
