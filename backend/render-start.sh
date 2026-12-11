#!/bin/sh
set -eu

export ASPNETCORE_URLS="http://+:${PORT:-8080}"
export PublicApi__Url="${PublicApi__Url:-https://${RENDER_EXTERNAL_HOSTNAME:?Missing Render hostname}}"

dotnet /app/Affiliate.Api.dll --migrate
unset ConnectionStrings__Migration
exec dotnet /app/Affiliate.Api.dll
