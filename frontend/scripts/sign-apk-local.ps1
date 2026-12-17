param(
    [Parameter(Mandatory = $true)]
    [string]$InputApk,
    [string]$OutputApk = "",
    [string]$KeystorePath = "$env:USERPROFILE\.android\debug.keystore",
    [string]$StorePass = "android",
    [string]$KeyAlias = "androiddebugkey",
    [string]$KeyPass = "android"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $InputApk)) {
    throw "Input APK not found: $InputApk"
}
if (-not (Test-Path $KeystorePath)) {
    throw "Keystore not found: $KeystorePath"
}

$apksigJar = Get-ChildItem -Path "$env:USERPROFILE\.gradle\caches" -Filter "apksig-*.jar" -Recurse |
    Where-Object { $_.Name -notmatch "-sources\.jar$|-javadoc\.jar$" } |
    Sort-Object Length -Descending |
    Select-Object -First 1 -ExpandProperty FullName

if (-not $apksigJar) {
    throw "Could not find apksig-*.jar in $env:USERPROFILE\.gradle\caches"
}

$jdkBin = "$env:USERPROFILE\.jdks\ms-17.0.18\bin"
if (-not (Test-Path "$jdkBin\javac.exe")) {
    $jdkBin = (Get-Command javac.exe).Source | Split-Path -Parent
}

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$classesDir = Join-Path $env:TEMP "loanapp-apksigner-classes"
New-Item -ItemType Directory -Force -Path $classesDir | Out-Null

& "$jdkBin\javac.exe" -cp $apksigJar -d $classesDir (Join-Path $scriptDir "ApkSignTool.java")
if ($LASTEXITCODE -ne 0) { throw "Failed to compile ApkSignTool.java" }

$resolvedInput = (Resolve-Path $InputApk).Path
$inPlace = [string]::IsNullOrWhiteSpace($OutputApk) -or ($OutputApk -eq $resolvedInput)
$tempOut = if ($inPlace) { "$resolvedInput.signed.tmp" } else { $OutputApk }

& "$jdkBin\java.exe" -cp "$classesDir;$apksigJar" ApkSignTool $resolvedInput $tempOut $KeystorePath $StorePass $KeyAlias $KeyPass
if ($LASTEXITCODE -ne 0) { throw "Failed to sign APK" }

if ($inPlace) {
    Move-Item -Force $tempOut $resolvedInput
    Write-Output "Signed in-place: $resolvedInput"
} else {
    Write-Output "Signed output: $tempOut"
}
