using TrikeGo.Domain;

namespace TrikeGo.Application.Fleet;

public sealed class Vehicle
{
    public int DriverId { get; init; }

    public required VehicleType Type { get; init; }

    public required int Seats { get; init; }

    /// <summary>How far the battery still reaches. Empty for a regular trike.</summary>
    public int? ChargeMetres { get; set; }

    /// <summary>The charge after the battery has been swapped (BATTERY-3).</summary>
    public int? SeededChargeMetres { get; init; }
}
