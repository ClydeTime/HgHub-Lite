$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
node scripts/build.mjs
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
$addresses = Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notmatch '^(127\.|169\.254\.)' -and $_.InterfaceAlias -notmatch 'Loopback' }
Write-Host 'Connect iPhone to the same Wi-Fi, then add ONE matching URL in Surge/Loon:'
foreach ($address in $addresses) {
    Write-Host ('Surge: http://' + $address.IPAddress + ':8787/download/HGhub.sgmodule')
    Write-Host ('Loon:  http://' + $address.IPAddress + ':8787/download/HGhub.plugin')
}
Write-Host 'Enable script + MITM; trust the app certificate. Open https://hghub_lite.com in Safari.'
Write-Host 'Keep this window open until module and script downloads finish. Ctrl+C stops the server.'
node --use-env-proxy scripts/serve.mjs
