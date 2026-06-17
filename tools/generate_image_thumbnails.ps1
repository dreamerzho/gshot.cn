param(
    [string]$SourcePath = '',
    [int]$MaxSize = 720,
    [int]$JpegQuality = 76
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$encoder = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' } | Select-Object -First 1
$qualityParam = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [int64]$JpegQuality)
$encoderParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
$encoderParams.Param[0] = $qualityParam

function New-ThumbPath {
    param([string]$Path)
    $fullPath = [System.IO.Path]::GetFullPath($Path)
    $rootPrefix = [System.IO.Path]::GetFullPath($root).TrimEnd('\') + '\'
    if (-not $fullPath.StartsWith($rootPrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
        return $null
    }
    $relative = $fullPath.Substring($rootPrefix.Length).Replace('\', '/')
    if ($relative.StartsWith('assets/site/')) {
        $rest = $relative.Substring('assets/site/'.Length)
        return Join-Path $root ('assets/site/thumbs/' + $rest + '.jpg')
    }
    if ($relative.StartsWith('admin/uploads/')) {
        $rest = $relative.Substring('admin/uploads/'.Length)
        return Join-Path $root ('admin/uploads/thumbs/' + $rest + '.jpg')
    }
    if ($relative.StartsWith('outputs/site-assets/')) {
        $rest = $relative.Substring('outputs/site-assets/'.Length)
        return Join-Path $root ('outputs/site-assets/thumbs/' + $rest + '.jpg')
    }
    return $null
}

function Convert-ToThumb {
    param([string]$Path)

    $thumbPath = New-ThumbPath -Path $Path
    if (-not $thumbPath) { return $false }
    if ($Path -like '*\thumbs\*' -or $Path -like '*/thumbs/*') { return $false }

    $src = $null
    $canvas = $null
    $graphics = $null
    try {
        $src = [System.Drawing.Image]::FromFile($Path)
        $scale = [Math]::Min(1.0, $MaxSize / [Math]::Max($src.Width, $src.Height))
        $width = [Math]::Max(1, [int][Math]::Round($src.Width * $scale))
        $height = [Math]::Max(1, [int][Math]::Round($src.Height * $scale))

        $dir = Split-Path -Parent $thumbPath
        if (-not (Test-Path -LiteralPath $dir)) {
            New-Item -ItemType Directory -Force -Path $dir | Out-Null
        }

        $canvas = New-Object System.Drawing.Bitmap($width, $height)
        $graphics = [System.Drawing.Graphics]::FromImage($canvas)
        $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
        $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $graphics.Clear([System.Drawing.Color]::White)
        $graphics.DrawImage($src, 0, 0, $width, $height)
        $canvas.Save($thumbPath, $encoder, $encoderParams)
        return $true
    } finally {
        if ($graphics) { $graphics.Dispose() }
        if ($canvas) { $canvas.Dispose() }
        if ($src) { $src.Dispose() }
    }
}

$patterns = @('*.jpg', '*.jpeg', '*.png', '*.gif', '*.webp')
$roots = @(
    (Join-Path $root 'assets/site'),
    (Join-Path $root 'admin/uploads'),
    (Join-Path $root 'outputs/site-assets/cases')
)

$created = 0
$skipped = 0
if ($SourcePath) {
    $resolvedSource = (Resolve-Path -LiteralPath $SourcePath).Path
    try {
        if (Convert-ToThumb -Path $resolvedSource) { $created++ } else { $skipped++ }
    } catch {
        Write-Warning ("Failed: {0} :: {1}" -f $resolvedSource, $_.Exception.Message)
        $skipped++
    }
} else {
    foreach ($sourceRoot in $roots) {
        if (-not (Test-Path -LiteralPath $sourceRoot)) { continue }
        foreach ($pattern in $patterns) {
            Get-ChildItem -LiteralPath $sourceRoot -Recurse -File -Filter $pattern | ForEach-Object {
                try {
                    if (Convert-ToThumb -Path $_.FullName) { $created++ } else { $skipped++ }
                } catch {
                    Write-Warning ("Failed: {0} :: {1}" -f $_.FullName, $_.Exception.Message)
                    $skipped++
                }
            }
        }
    }
}

[pscustomobject]@{
    Created = $created
    Skipped = $skipped
    MaxSize = $MaxSize
    JpegQuality = $JpegQuality
}
