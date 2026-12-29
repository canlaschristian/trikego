namespace TrikeGo.Domain;

/// <summary>A place on the earth, in degrees.</summary>
public readonly record struct GeoPoint(double Latitude, double Longitude);
