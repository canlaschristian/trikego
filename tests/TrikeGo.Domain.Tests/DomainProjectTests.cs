using System.Xml.Linq;
using Xunit;

namespace TrikeGo.Domain.Tests;

public sealed class DomainProjectTests
{
    [Fact(DisplayName = "M1-7 Domain references nothing, not a single package")]
    public void Domain_references_nothing()
    {
        var project = XDocument.Load(
            Path.Combine(RepositoryRoot(), "src", "TrikeGo.Domain", "TrikeGo.Domain.csproj"));

        var references = project.Descendants()
            .Where(element => element.Name.LocalName.EndsWith("Reference", StringComparison.Ordinal))
            .Select(element => element.ToString());

        Assert.Empty(references);
    }

    private static string RepositoryRoot()
    {
        var folder = new DirectoryInfo(AppContext.BaseDirectory);
        while (!File.Exists(Path.Combine(folder.FullName, "TrikeGo.slnx")))
        {
            folder = folder.Parent ?? throw new InvalidOperationException("No TrikeGo.slnx above the tests.");
        }

        return folder.FullName;
    }
}
