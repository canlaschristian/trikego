// Fetches the 132 routes between the twelve stops from the public OSRM server and writes them to
// routes.json. Moves each stop in stops.json to the road point that the server returns (STOP-2).
//
// Run it by hand in the root of the repository, and only after the list of stops has changed:
//   dotnet run data/fetch-routes.cs
// It never runs in the build or in CI. The server is a gift of volunteers, so the script uses one
// connection, waits a second before every request and says who is asking.

// Without this line .NET switches off the way in which this script reads JSON.
#:property PublishAot=false

using System.Globalization;
using System.Net.Http.Json;
using System.Text.Encodings.Web;
using System.Text.Json;

const string Server = "https://router.project-osrm.org";
const string UserAgent = "TrikeGo/0.1 (portfolio project, fetches 132 routes once)";
const string Licence =
    "© OpenStreetMap contributors, Open Database License (ODbL) 1.0, https://opendatacommons.org/licenses/odbl/1-0/";

var web = new JsonSerializerOptions(JsonSerializerDefaults.Web);
var stops = JsonSerializer.Deserialize<StopsFile>(File.ReadAllText("data/stops.json"), web)!.Stops;
var today = TimeProvider.System.GetLocalNow().ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
var roadPoints = new Dictionary<string, double[]>();
var routes = new List<string>();

using var http = new HttpClient();
http.DefaultRequestHeaders.UserAgent.ParseAdd(UserAgent);

foreach (var from in stops)
{
    foreach (var to in stops.Where(stop => stop != from))
    {
        await Task.Delay(TimeSpan.FromSeconds(1));
        var answer = (await http.GetFromJsonAsync<Answer>(
            $"{Server}/route/v1/driving/{Text(from)};{Text(to)}?overview=full&geometries=geojson", web))!;
        var route = answer.Routes[0];

        Remember(from, answer.Waypoints[0]);
        Remember(to, answer.Waypoints[1]);
        // Put together by hand, so that the file has one line for each route.
        routes.Add($$"""    { "from": {{Json(from.Id)}}, "to": {{Json(to.Id)}}, "metres": {{Math.Round(route.Distance)}}, "line": {{Json(route.Geometry.Coordinates)}} }""");
        Console.WriteLine($"{routes.Count,3}  {from.Name} > {to.Name}: {Math.Round(route.Distance)} m");
    }
}

// Written only now, so that a request that fails leaves both files as they were.
File.WriteAllText("data/routes.json", Page("Routes", "Lines are lists of [longitude, latitude].", "routes", routes));
File.WriteAllText("data/stops.json", Page("Positions", "Each is the road point that the server returned for the stop.", "stops",
    stops.Select(stop => $$"""    { "id": {{Json(stop.Id)}}, "name": {{Json(stop.Name)}}, "latitude": {{Number(roadPoints[stop.Id][1])}}, "longitude": {{Number(roadPoints[stop.Id][0])}} }""")));

void Remember(StopEntry stop, Waypoint waypoint)
{
    if (!roadPoints.TryAdd(stop.Id, waypoint.Location) && !roadPoints[stop.Id].SequenceEqual(waypoint.Location))
    {
        throw new InvalidOperationException($"The server puts {stop.Name} at two places. Choose a point closer to its road.");
    }
}

string Page(string what, string note, string list, IEnumerable<string> lines) =>
    $$"""
    {
      "source": "{{what}} from OpenStreetMap, by the OSRM server {{Server}} (car profile). {{note}}",
      "date": "{{today}}",
      "licence": "{{Licence}}",
      "{{list}}": [
    {{string.Join(",\n", lines)}}
      ]
    }

    """.ReplaceLineEndings("\n");

string Text(StopEntry stop) => $"{Number(stop.Longitude)},{Number(stop.Latitude)}";
string Number(double value) => value.ToString(CultureInfo.InvariantCulture);
string Json(object value) => JsonSerializer.Serialize(value, new JsonSerializerOptions { Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping });

internal sealed record StopsFile(StopEntry[] Stops);
internal sealed record StopEntry(string Id, string Name, double Latitude, double Longitude);
internal sealed record Answer(Route[] Routes, Waypoint[] Waypoints);
internal sealed record Route(double Distance, Geometry Geometry);
internal sealed record Geometry(double[][] Coordinates);
internal sealed record Waypoint(double[] Location);
