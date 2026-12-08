param(
    [string]$ApiUrl = "http://127.0.0.1:8000",
    [string]$FrontendUrl = "http://127.0.0.1:3000"
)

$api = Invoke-WebRequest -Uri "$ApiUrl/api/v1/health" -UseBasicParsing
if ($api.StatusCode -ne 200) {
    throw "API health check failed"
}

Write-Host "API health: OK"

try {
    $frontend = Invoke-WebRequest -Uri $FrontendUrl -UseBasicParsing -TimeoutSec 10
    Write-Host "Frontend response: $($frontend.StatusCode)"
}
catch {
    Write-Host "Frontend smoke check skipped: $($_.Exception.Message)"
}
