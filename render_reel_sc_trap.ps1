$ScreenFile = "2026-12-31 00-53-14.mp4"
$VoiceFile  = "New Recording 2.m4a"
$BgmFile    = "bgm.mp3"
$OutFile    = "reel_sc_trap_final.mp4"
$Speed      = 1.09

if (!(Test-Path $ScreenFile)) {
    $autoVid = Get-ChildItem -Filter "*.mp4" | Where-Object { $_.Name -ne $OutFile } | Select-Object -First 1
    if ($autoVid) { $ScreenFile = $autoVid.Name } else { Write-Error "Folder mein MP4 video nahi mili!"; exit 1 }
}
if (!(Test-Path $VoiceFile)) {
    $autoAud = Get-ChildItem -Include "*.m4a","*.mp3","*.wav" -File | Where-Object { $_.Name -ne $BgmFile } | Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($autoAud) { $VoiceFile = $autoAud.Name } else { Write-Error "Folder mein voiceover audio nahi mili!"; exit 1 }
}

Write-Host "Using Video: $ScreenFile | Audio: $VoiceFile" -ForegroundColor Cyan

$ci        = [System.Globalization.CultureInfo]::InvariantCulture
$rawDurStr = & ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$VoiceFile"
$rawDur    = [double]::Parse($rawDurStr.Trim(), $ci)
$totalDur  = [math]::Round(($rawDur / $Speed), 2)

$dur1 = [math]::Round($totalDur * 0.62, 2)
$dur2 = [math]::Round($totalDur * 0.14, 2)
$dur3 = [math]::Round(($totalDur - $dur1 - $dur2 + 0.30), 2)

$d1 = $dur1.ToString($ci)
$d2 = $dur2.ToString($ci)
$d3 = $dur3.ToString($ci)
$td = $totalDur.ToString($ci)
$sp = $Speed.ToString($ci)

$hasBgm = Test-Path $BgmFile

$lines = @(
    "[0:v]trim=start=55:duration=$d1,setpts=PTS-STARTPTS[v1];",
    "[0:v]trim=start=803:duration=$d2,setpts=PTS-STARTPTS[v2];",
    "[0:v]trim=start=832:duration=$d3,setpts=PTS-STARTPTS[v3];",
    "[v1][v2][v3]concat=n=3:v=1:a=0,fps=30,crop=iw*0.58:ih:(iw-iw*0.58)/2:0,scale=1040:1040:force_original_aspect_ratio=decrease:flags=lanczos,pad=1080:1920:(ow-iw)/2:315:color=#0B0F19,drawtext=fontfile='C\:/Windows/Fonts/arialbd.ttf':expansion=none:text='UPSC POLITY TRAP (-0.66)':fontcolor=#FACC15:fontsize=54:x=(w-text_w)/2:y=145:shadowcolor=black@0.8:shadowx=2:shadowy=2,drawtext=fontfile='C\:/Windows/Fonts/arial.ttf':expansion=none:text='Judge Removal Motion - True or False?':fontcolor=#E2E8F0:fontsize=34:x=(w-text_w)/2:y=220,drawtext=fontfile='C\:/Windows/Fonts/arialbd.ttf':expansion=none:text='Free PYQ Audit & Mistake Vault':fontcolor=#F8FAFC:fontsize=34:x=(w-text_w)/2:y=1430,drawtext=fontfile='C\:/Windows/Fonts/arialbd.ttf':expansion=none:text='sahitick.in  (Link in Bio)':fontcolor=#38BDF8:fontsize=38:x=(w-text_w)/2:y=1485[vbase];",
    "color=c=#22C55E:s=1080x10:r=30:d=$td[bar];",
    "[vbase][bar]overlay=x='-w+(w*t/$td)':y=1385:shortest=1[vout];"
)

if ($hasBgm) {
    Write-Host "BGM mila ($BgmFile) - auto-ducking ON" -ForegroundColor Yellow
    $lines += "[1:a]highpass=f=85,afftdn=nf=-22,atempo=$sp,dynaudnorm=f=150:g=15,volume=1.35,aformat=sample_rates=44100:channel_layouts=stereo[vo];"
    $lines += "[2:a]atrim=0:$td,asetpts=PTS-STARTPTS,volume=0.14,aformat=sample_rates=44100:channel_layouts=stereo[bgm];"
    $lines += "[vo]asplit=2[vo_main][vo_sc];"
    $lines += "[bgm][vo_sc]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=250[bgm_duck];"
    $lines += "[vo_main][bgm_duck]amix=inputs=2:duration=first:dropout_transition=0[aout]"
} else {
    Write-Host "BGM nahi mila - clean voice-only render chal raha hai" -ForegroundColor Yellow
    $lines += "[1:a]highpass=f=85,afftdn=nf=-22,atempo=$sp,dynaudnorm=f=150:g=15,volume=1.35,aformat=sample_rates=44100:channel_layouts=stereo[aout]"
}

$lines | Set-Content -Path "filter_sc_trap.txt" -Encoding ASCII

if ($hasBgm) {
    & ffmpeg -y -i "$ScreenFile" -i "$VoiceFile" -stream_loop -1 -i "$BgmFile" -filter_complex_script "filter_sc_trap.txt" -map "[vout]" -map "[aout]" -c:v libx264 -preset fast -crf 20 -pix_fmt yuv420p -c:a aac -b:a 192k -t $td -movflags +faststart "$OutFile"
} else {
    & ffmpeg -y -i "$ScreenFile" -i "$VoiceFile" -filter_complex_script "filter_sc_trap.txt" -map "[vout]" -map "[aout]" -c:v libx264 -preset fast -crf 20 -pix_fmt yuv420p -c:a aac -b:a 192k -t $td -movflags +faststart "$OutFile"
}

Remove-Item "filter_sc_trap.txt" -ErrorAction SilentlyContinue
if (Test-Path $OutFile) {
    Write-Host "DONE! Upload-ready reel -> $OutFile" -ForegroundColor Green
    Invoke-Item $OutFile
}
