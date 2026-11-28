param(
  [Parameter(Mandatory=$true)]
  [string]$AudioPath
)

$ErrorActionPreference = "Stop"

try {
  Add-Type -AssemblyName System.Speech
  $rec = New-Object System.Speech.Recognition.SpeechRecognitionEngine
  $rec.LoadGrammar((New-Object System.Speech.Recognition.DictationGrammar))
  $rec.SetInputToWaveFile($AudioPath)

  $segments = @()
  $fullParts = @()

  while ($true) {
    $res = $rec.Recognize()
    if ($null -eq $res) { break }
    $text = $res.Text.Trim()
    if ($text.Length -gt 0) {
      $startSec = 0
      $endSec = 0
      if ($null -ne $res.Audio) {
        $startSec = [math]::Round($res.Audio.AudioPosition.TotalSeconds, 2)
        $endSec = [math]::Round(($res.Audio.AudioPosition + $res.Audio.Duration).TotalSeconds, 2)
      }
      $segments += [PSCustomObject]@{
        start = $startSec
        end = $endSec
        text = $text
        confidence = [math]::Round($res.Confidence, 2)
      }
      $fullParts += $text
    }
  }

  $rec.Dispose()

  $output = [PSCustomObject]@{
    engine = "Windows SpeechRecognitionEngine (offline)"
    language = "en-US"
    fullText = ($fullParts -join ". ")
    segments = $segments
  }

  $output | ConvertTo-Json -Depth 4 -Compress
} catch {
  $err = [PSCustomObject]@{
    error = $_.Exception.Message
    code = "TRANSCRIPTION_FAILED"
  }
  $err | ConvertTo-Json -Compress
  exit 1
}
