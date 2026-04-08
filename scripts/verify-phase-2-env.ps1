$ErrorActionPreference = "Stop"

$requiredPublicKeys = @(
  "NEXT_PUBLIC_SITE_URL",
  "NEXT_PUBLIC_GTM_ID",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "NEXT_PUBLIC_WHATSAPP_PHONE_NUMBER"
)

$requiredPrivateKeys = @(
  "SITE_URL",
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "GOOGLE_SERVICE_ACCOUNT_EMAIL",
  "GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY",
  "RESEND_API_KEY",
  "RESEND_FROM_EMAIL_DEV",
  "RESEND_FROM_EMAIL_PROD"
)

$missingPublicKeys = @(
  $requiredPublicKeys | Where-Object {
    [string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($_))
  }
)

$missingPrivateKeys = @(
  $requiredPrivateKeys | Where-Object {
    [string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($_))
  }
)

if ($missingPublicKeys.Count -gt 0 -or $missingPrivateKeys.Count -gt 0) {
  if ($missingPublicKeys.Count -gt 0) {
    Write-Host "Missing public env vars:"
    $missingPublicKeys | ForEach-Object { Write-Host " - $_" }
  }

  if ($missingPrivateKeys.Count -gt 0) {
    Write-Host "Missing private env vars:"
    $missingPrivateKeys | ForEach-Object { Write-Host " - $_" }
  }

  exit 1
}

Write-Host "Phase 2 env check passed."
Write-Host "Doppler project: locus-t-ai-backend"
Write-Host "Use Doppler to provide the required values; do not hardcode secrets."
