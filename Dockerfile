FROM node:26-slim AS client
WORKDIR /client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS server
WORKDIR /repository
COPY global.json Directory.Build.props Directory.Packages.props ./
COPY src/TrikeGo.Domain/TrikeGo.Domain.csproj src/TrikeGo.Domain/
COPY src/TrikeGo.Application/TrikeGo.Application.csproj src/TrikeGo.Application/
COPY src/TrikeGo.Infrastructure/TrikeGo.Infrastructure.csproj src/TrikeGo.Infrastructure/
COPY src/TrikeGo.Api/TrikeGo.Api.csproj src/TrikeGo.Api/
RUN dotnet restore src/TrikeGo.Api
COPY src/ src/
COPY data/ data/
RUN dotnet publish src/TrikeGo.Api --no-restore --configuration Release --output /app

# The default image is based on Ubuntu. Alpine and chiseled images have no time zone data,
# and the night rate will need it.
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=server /app ./
COPY --from=client /client/dist/client/browser ./wwwroot
# A user without rights that the image brings along. Without this line the app runs as root.
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "TrikeGo.Api.dll"]
