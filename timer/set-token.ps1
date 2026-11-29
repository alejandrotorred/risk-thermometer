# Set (or replace) the timer's GitHub token on Cloudflare. Run from timer/:  .\set-token.ps1
# The token is typed hidden, written to a git-ignored temp file only for the deploy, then deleted.
$secure = Read-Host "Paste the GitHub token (input is hidden), then press Enter" -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
$token = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr).Trim()
[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
if ($token.Length -lt 20) { Write-Host "That does not look like a token. Nothing changed."; exit 1 }
Set-Content -Path .secrets -Value "GITHUB_TOKEN=$token" -NoNewline -Encoding ascii
$token = $null
try {
    npx cf deploy --secrets-file .secrets
} finally {
    Remove-Item .secrets -ErrorAction SilentlyContinue
    Write-Host "Temp file deleted."
}
