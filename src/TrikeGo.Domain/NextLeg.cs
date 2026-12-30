namespace TrikeGo.Domain;

/// <summary>When and where a trike without a ride drives on (MOVE-3, MOVE-4).</summary>
public static class NextLeg
{
    /// <summary>The leg that starts now, or null while the trike is still driving, waits or stays where it is.</summary>
    public static Leg? Of(Leg leg, DateTimeOffset now, int bodyNumber, string? homeStopId, int? waitSeconds, City city) =>
        throw new NotImplementedException();
}
