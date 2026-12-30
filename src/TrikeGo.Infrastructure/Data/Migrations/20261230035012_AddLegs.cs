using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TrikeGo.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddLegs : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // The trikes so far have no leg, and nothing here knows at which stop they stand. The seed,
            // which runs right after this, creates them again.
            migrationBuilder.Sql("DELETE FROM drivers;");

            migrationBuilder.AddColumn<string>(
                name: "from_stop_id",
                table: "trike_positions",
                type: "text",
                nullable: false);

            migrationBuilder.AddColumn<int>(
                name: "leg_count",
                table: "trike_positions",
                type: "integer",
                nullable: false);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "leg_started_at",
                table: "trike_positions",
                type: "timestamp with time zone",
                nullable: false);

            migrationBuilder.AddColumn<string>(
                name: "to_stop_id",
                table: "trike_positions",
                type: "text",
                nullable: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "from_stop_id",
                table: "trike_positions");

            migrationBuilder.DropColumn(
                name: "leg_count",
                table: "trike_positions");

            migrationBuilder.DropColumn(
                name: "leg_started_at",
                table: "trike_positions");

            migrationBuilder.DropColumn(
                name: "to_stop_id",
                table: "trike_positions");
        }
    }
}
