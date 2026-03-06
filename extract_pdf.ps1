$pdfPath = 'C:\Users\Aarya\Downloads\brokfinder\SilentPulse_Platform_Blueprint.pdf'
if (Test-Path $pdfPath) {
    Write-Host "File exists, size: $((Get-Item $pdfPath).Length) bytes"
    $bytes = [System.IO.File]::ReadAllBytes($pdfPath)
    Write-Host "Bytes read: $($bytes.Length)"
    $encoding = [System.Text.Encoding]::GetEncoding('iso-8859-1')
    $text = $encoding.GetString($bytes)
    Write-Host "Text length: $($text.Length)"
    $printable = $text -replace '[^\x20-\x7E\r\n]', ' '
    $printable | Out-File 'C:\Users\Aarya\Downloads\brokfinder\pdf_text.txt' -Encoding UTF8
    Write-Host "Done"
} else {
    Write-Host "File not found!"
}
