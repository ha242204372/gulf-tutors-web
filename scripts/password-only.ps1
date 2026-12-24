$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$secure=Read-Host "VIZPROLMS - PASSWORD ONLY - PostgreSQL 17 password (hidden)" -AsSecureString
$ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
  [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes([Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr))) | node scripts/password-only.mjs
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
  $secure.Dispose()
}

Read-Host "Press Enter to close"


