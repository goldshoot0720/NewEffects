# Run in Windows PowerShell with Microsoft Hanhan Desktop and FFmpeg.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$root = Split-Path $PSScriptRoot
$voice = New-Object System.Speech.Synthesis.SpeechSynthesizer
$voice.SelectVoice('Microsoft Hanhan Desktop')
$voice.Rate = 0
$folder = Join-Path ([IO.Path]::GetTempPath()) ('neweffects-guide-' + [Guid]::NewGuid())
New-Item -Path $folder -ItemType Directory | Out-Null
$guides = Get-Content -LiteralPath (Join-Path $root 'cli/guides.json') -Raw -Encoding UTF8 | ConvertFrom-Json
try {
  foreach ($name in @('web','mobile','desktop')) {
    $source = Join-Path $root "assets/promo/$name.webm"
    $target = Join-Path $root "assets/promo/$name-voice.m4a"
    $inputs = @('-v','error','-nostdin','-y','-i',$source)
    $filters = @('[0:a]aresample=44100,volume=0.16[bed]')
    $streams = '[bed]'
    $rows = $guides.$name
    for ($i=0; $i -lt $rows.Count; $i++) {
      $wav = Join-Path $folder "$name-$i.wav"
      $voice.SetOutputToWaveFile($wav)
      $voice.Speak($rows[$i][1])
      $voice.SetOutputToNull()
      $span = [double](& ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 $wav)
      $end = if ($i+1 -lt $rows.Count) { $rows[$i+1][0] } else { 90 }
      $speed = [Math]::Max(1.0, $span / ($end - $rows[$i][0] - 0.32))
      if ($speed -gt 1.32) { throw "Shorten line $i in $name ($speed)" }
      $ratio = $speed.ToString('F4',[Globalization.CultureInfo]::InvariantCulture)
      $delay = [int]($rows[$i][0]*1000)
      $n = $i+1
      $inputs += @('-i',$wav)
      $filters += "[$($n):a]aresample=44100,atempo=$ratio,adelay=$($delay):all=1[v$n]"
      $streams += "[v$n]"
    }
    $filters += "$($streams)amix=inputs=$($rows.Count+1):duration=first:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=9[a]"
    & ffmpeg @inputs -filter_complex ($filters -join ';') -map '[a]' -t 90 -c:a aac -ar 44100 -b:a 112k -movflags +faststart $target
    if ($LASTEXITCODE -ne 0) { throw "FFmpeg failed for $name" }
    Write-Output $target
  }
} finally {
  $voice.Dispose()
  Get-ChildItem -LiteralPath $folder -File -Filter '*.wav' | Remove-Item
  Remove-Item -LiteralPath $folder
}
