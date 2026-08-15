<#
  Build dist\app-volume-mixer.icuewidget on Windows.

  If the official iCUE Widget CLI is installed it is used for validation and
  packaging. Otherwise the widget folder is zipped directly, which is the same
  container format (.icuewidget is a plain ZIP with the widget files at the
  archive root).
#>

$ErrorActionPreference = "Stop"

$root = Resolve-Path (Join-Path $PSScriptRoot "..")
$src = Join-Path $root "widget"
$outDir = Join-Path $root "dist"
$out = Join-Path $outDir "app-volume-mixer.icuewidget"

New-Item -ItemType Directory -Force -Path $outDir | Out-Null
if (Test-Path $out) { Remove-Item -LiteralPath $out -Force }

$cli = (Get-Command icuewidget -ErrorAction SilentlyContinue)?.Source
if (-not $cli) {
    $candidate = Join-Path $env:LOCALAPPDATA "Programs\iCUEWidgetCLI\bin\icuewidget.exe"
    if (Test-Path $candidate) { $cli = $candidate }
}

if ($cli) {
    Write-Host "==> Validating with the official CLI"
    & $cli validate $src
    if ($LASTEXITCODE -ne 0) { throw "icuewidget validate failed" }

    Write-Host "==> Packaging with the official CLI"
    & $cli package $src --output $out
    if ($LASTEXITCODE -ne 0) { throw "icuewidget package failed" }
}
else {
    Write-Host "iCUE Widget CLI not found - packaging the ZIP directly."
    Write-Host "Install it from https://www.corsair.com/downloads for official validation."

    Add-Type -AssemblyName System.IO.Compression
    Add-Type -AssemblyName System.IO.Compression.FileSystem

    $zip = [System.IO.Compression.ZipFile]::Open($out, [System.IO.Compression.ZipArchiveMode]::Create)
    try {
        $srcFull = [System.IO.Path]::GetFullPath($src).TrimEnd('\')
        $files = Get-ChildItem -LiteralPath $srcFull -Recurse -File | ForEach-Object {
            [PSCustomObject]@{
                File     = $_
                Relative = $_.FullName.Substring($srcFull.Length + 1).Replace('\', '/')
            }
        }

        $priority = @("index.html", "manifest.json", "translation.json", "resources/icon.svg")
        $ordered = @()
        foreach ($name in $priority) { $ordered += $files | Where-Object { $_.Relative -eq $name } }
        $ordered += $files | Where-Object { $priority -notcontains $_.Relative } | Sort-Object Relative

        foreach ($item in $ordered) {
            $entry = $zip.CreateEntry($item.Relative, [System.IO.Compression.CompressionLevel]::Optimal)
            $entryStream = $entry.Open()
            $fileStream = [System.IO.File]::OpenRead($item.File.FullName)
            try { $fileStream.CopyTo($entryStream) }
            finally { $fileStream.Dispose(); $entryStream.Dispose() }
        }
    }
    finally { $zip.Dispose() }
}

Write-Host ""
Write-Host "==> Built $out ($((Get-Item $out).Length) bytes)"
