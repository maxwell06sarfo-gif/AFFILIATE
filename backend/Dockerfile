FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY backend/Affiliate.Api/Affiliate.Api.csproj backend/Affiliate.Api/packages.lock.json backend/Affiliate.Api/
RUN dotnet restore backend/Affiliate.Api/Affiliate.Api.csproj --locked-mode
COPY backend/Affiliate.Api/ backend/Affiliate.Api/
RUN dotnet publish backend/Affiliate.Api/Affiliate.Api.csproj -c Release --no-restore -o /publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0.16
WORKDIR /app
COPY --from=build /publish .
COPY backend/render-start.sh /app/render-start.sh
COPY backend/supabase-ca.crt /app/supabase-ca.crt
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
USER $APP_UID
CMD ["dotnet", "/app/Affiliate.Api.dll"]

