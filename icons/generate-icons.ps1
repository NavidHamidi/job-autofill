# Génère les icônes PNG de l'extension (16, 32, 48, 128).
# Usage : powershell -ExecutionPolicy Bypass -File icons\generate-icons.ps1
Add-Type -AssemblyName System.Drawing

$dest = $PSScriptRoot

function New-RoundedRectPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $path.AddArc($x, $y, $d, $d, 180, 90)
  $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  return $path
}

foreach ($size in 16, 32, 48, 128) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.Clear([System.Drawing.Color]::Transparent)
  $scale = $size / 128.0
  $g.ScaleTransform($scale, $scale)

  $bgPath = New-RoundedRectPath 4 4 120 120 28
  $rect = New-Object System.Drawing.RectangleF(4, 4, 120, 120)
  $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $rect,
    [System.Drawing.Color]::FromArgb(34, 197, 94),
    [System.Drawing.Color]::FromArgb(21, 128, 61),
    45
  )
  $g.FillPath($bgBrush, $bgPath)

  $shadowPath = New-RoundedRectPath 35 23 58 88 9
  $shadowBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(55, 0, 0, 0))
  $g.FillPath($shadowBrush, $shadowPath)

  $pagePath = New-RoundedRectPath 33 20 58 88 9
  $white = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
  $g.FillPath($white, $pagePath)

  $fold = [System.Drawing.PointF[]]@(
    (New-Object System.Drawing.PointF(71, 20)),
    (New-Object System.Drawing.PointF(91, 20)),
    (New-Object System.Drawing.PointF(91, 40))
  )
  $foldBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(226, 232, 240))
  $g.FillPolygon($foldBrush, $fold)

  $lineBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(22, 163, 74))
  foreach ($line in @(@(45, 50, 32), @(45, 64, 32), @(45, 78, 22))) {
    $linePath = New-RoundedRectPath $line[0] $line[1] $line[2] 6 3
    $g.FillPath($lineBrush, $linePath)
    $linePath.Dispose()
  }

  $checkCircle = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
  $g.FillEllipse($checkCircle, 66, 66, 48, 48)
  $checkPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(22, 163, 74), 7)
  $checkPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $checkPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $checkPen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
  $points = [System.Drawing.PointF[]]@(
    (New-Object System.Drawing.PointF(78, 90)),
    (New-Object System.Drawing.PointF(87, 99)),
    (New-Object System.Drawing.PointF(102, 82))
  )
  $g.DrawLines($checkPen, $points)

  $out = Join-Path $dest ("icon{0}.png" -f $size)
  $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)

  $g.Dispose()
  $bmp.Dispose()
  $bgBrush.Dispose()
  $bgPath.Dispose()
  $shadowBrush.Dispose()
  $shadowPath.Dispose()
  $white.Dispose()
  $pagePath.Dispose()
  $foldBrush.Dispose()
  $lineBrush.Dispose()
  $checkCircle.Dispose()
  $checkPen.Dispose()
}

Write-Host "Icônes générées dans $dest"
