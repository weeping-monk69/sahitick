$ErrorActionPreference = "Stop"

$vid1 = "2027-01-01 19-17-57.mp4"
$vid2 = "2027-01-01 20-23-07.mp4"

# Auto-pick exact new filenames (with safe fallback)
$aud1 = if (Test-Path "New Recording (1).m4a") { "New Recording (1).m4a" } else { "New Recording.m4a" }
$aud2 = if (Test-Path "New Recording 2 (1).m4a") { "New Recording 2 (1).m4a" } else { "New Recording 2.m4a" }
$aud3 = if (Test-Path "New Recording 3 (1).m4a") { "New Recording 3 (1).m4a" } else { "New Recording 3.m4a" }

foreach ($f in @($vid1, $vid2, $aud1, $aud2, $aud3)) {
    if (-not (Test-Path $f)) {
        Write-Host "MISSING FILE: $f" -ForegroundColor Red
        exit 1
    }
}

Write-Host "Using Audio Files:" -ForegroundColor Yellow
Write-Host "  Reel 1 -> $aud1"
Write-Host "  Reel 2 -> $aud2"
Write-Host "  Reel 3 -> $aud3"

$fontBold = "C\:/Windows/Fonts/segoeuib.ttf"
$fontReg  = "C\:/Windows/Fonts/segoeui.ttf"

# Crisp viral audio: de-noise + trim dead pauses + punchy voice + 1.10x pace + IG/YT loudness
$audioChain = "highpass=f=85,afftdn=nf=-22,silenceremove=start_periods=1:start_threshold=-42dB:stop_periods=-1:stop_duration=0.40:stop_threshold=-42dB,acompressor=threshold=-18dB:ratio=3:attack=10:release=80,atempo=1.10,loudnorm=I=-14:TP=-1.5:LRA=9"

# Tight 1:1 card crop (removes Chrome tabs, OBS black bars & taskbar) on exact #F5EFE6 paper canvas
$cardFrame = "crop=1040:924:440:100,pad=1080:1920:20:482:color=#F5EFE6,drawbox=x=18:y=480:w=1044:h=928:color=#D6CBB8:t=3"

# --- REEL 1: Day 1 - RBI PYQ + Note Printing Trap ---
Write-Host "`n[1/3] Rendering reel1_day1_rbi_viral.mp4 ..." -ForegroundColor Cyan
$fc1 = "[0:v]trim=start=124:end=132,setpts=PTS-STARTPTS,fps=30[v0];" +
       "[0:v]trim=start=154:end=163,setpts=PTS-STARTPTS,fps=30[v1];" +
       "[0:v]trim=start=236:end=258,setpts=PTS-STARTPTS,fps=30[v2];" +
       "[v0][v1][v2]concat=n=3:v=1:a=0,$cardFrame," +
       "drawbox=x=310:y=248:w=460:h=56:color=#B45309:t=fill," +
       "drawtext=fontfile='$fontBold':text='DAY 1 - PRELIMS 2027':fontcolor=#FFFFFF:fontsize=30:x=(w-text_w)/2:y=261," +
       "drawtext=fontfile='$fontBold':text='RBI Note Printing = Income?':fontcolor=#1C1917:fontsize=54:x=(w-text_w)/2:y=328," +
       "drawtext=fontfile='$fontBold':text='4 Silly Mistakes = -2.64 Bleed':fontcolor=#9A3412:fontsize=34:x=(w-text_w)/2:y=404," +
       "drawtext=fontfile='$fontBold':text='sahitick.in':fontcolor=#1C1917:fontsize=34:x=(w-text_w)/2:y=1448," +
       "drawtext=fontfile='$fontReg':text='PYQ Micro-Themes + Auto Mistake Vault':fontcolor=#78716C:fontsize=26:x=(w-text_w)/2:y=1494[vbase];" +
       "color=c=#D97706:s=1080x7:r=30[bar];" +
       "[vbase][bar]overlay=x='-1080+36*t':y=473:shortest=1[vout];" +
       "[1:a]$audioChain[aout]"

ffmpeg -y -i $vid1 -i $aud1 -filter_complex $fc1 -map "[vout]" -map "[aout]" -c:v libx264 -preset fast -crf 19 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "reel1_day1_rbi_viral.mp4"

# --- REEL 2: Day 2 - UPSC 2020 "NOT" Trap ---
Write-Host "`n[2/3] Rendering reel2_not_trap_viral.mp4 ..." -ForegroundColor Cyan
$fc2 = "[0:v]trim=start=947:end=959,setpts=PTS-STARTPTS,fps=30[v0];" +
       "[0:v]trim=start=1376:end=1388,setpts=PTS-STARTPTS,fps=30[v1];" +
       "[0:v]trim=start=1295:end=1312,setpts=PTS-STARTPTS,fps=30[v2];" +
       "[v0][v1][v2]concat=n=3:v=1:a=0,$cardFrame," +
       "drawbox=x=300:y=248:w=480:h=56:color=#B45309:t=fill," +
       "drawtext=fontfile='$fontBold':text='30 DIN - 30 PRELIMS TRAPS':fontcolor=#FFFFFF:fontsize=30:x=(w-text_w)/2:y=261," +
       "drawtext=fontfile='$fontBold':text='Ek Word Miss Kiya = Minus':fontcolor=#1C1917:fontsize=54:x=(w-text_w)/2:y=328," +
       "drawtext=fontfile='$fontBold':text='UPSC 2020 Economy PYQ (NOT Trap)':fontcolor=#9A3412:fontsize=34:x=(w-text_w)/2:y=404," +
       "drawtext=fontfile='$fontBold':text='sahitick.in':fontcolor=#1C1917:fontsize=34:x=(w-text_w)/2:y=1448," +
       "drawtext=fontfile='$fontReg':text='5-Sec Negative Word Scan Rule':fontcolor=#78716C:fontsize=26:x=(w-text_w)/2:y=1494[vbase];" +
       "color=c=#D97706:s=1080x7:r=30[bar];" +
       "[vbase][bar]overlay=x='-1080+34*t':y=473:shortest=1[vout];" +
       "[1:a]$audioChain[aout]"

ffmpeg -y -i $vid2 -i $aud2 -filter_complex $fc2 -map "[vout]" -map "[aout]" -c:v libx264 -preset fast -crf 19 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "reel2_not_trap_viral.mp4"

# --- REEL 3: Day 3 - 500 PYQ Data Audit ---
Write-Host "`n[3/3] Rendering reel3_500_audit_viral.mp4 ..." -ForegroundColor Cyan
$fc3 = "[0:v]trim=start=1404:end=1414,setpts=PTS-STARTPTS,fps=30[v0];" +
       "[0:v]trim=start=1415:end=1425,setpts=PTS-STARTPTS,fps=30[v1];" +
       "[0:v]trim=start=1380:end=1389,setpts=PTS-STARTPTS,fps=30[v2];" +
       "[0:v]trim=start=1145:end=1157,setpts=PTS-STARTPTS,fps=30[v3];" +
       "[v0][v1][v2][v3]concat=n=4:v=1:a=0,$cardFrame," +
       "drawbox=x=305:y=248:w=470:h=56:color=#B45309:t=fill," +
       "drawtext=fontfile='$fontBold':text='500 PYQ AUDIT - DATA':fontcolor=#FFFFFF:fontsize=30:x=(w-text_w)/2:y=261," +
       "drawtext=fontfile='$fontBold':text='14-15 Marks Yahin Kat Rahe The':fontcolor=#1C1917:fontsize=50:x=(w-text_w)/2:y=328," +
       "drawtext=fontfile='$fontBold':text='Zero New Books - Only 3 Rules':fontcolor=#9A3412:fontsize=34:x=(w-text_w)/2:y=404," +
       "drawtext=fontfile='$fontBold':text='sahitick.in':fontcolor=#1C1917:fontsize=34:x=(w-text_w)/2:y=1448," +
       "drawtext=fontfile='$fontReg':text='Track Bleed - Fix Repeatable Traps':fontcolor=#78716C:fontsize=26:x=(w-text_w)/2:y=1494[vbase];" +
       "color=c=#D97706:s=1080x7:r=30[bar];" +
       "[vbase][bar]overlay=x='-1080+36*t':y=473:shortest=1[vout];" +
       "[1:a]$audioChain[aout]"

ffmpeg -y -i $vid2 -i $aud3 -filter_complex $fc3 -map "[vout]" -map "[aout]" -c:v libx264 -preset fast -crf 19 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "reel3_500_audit_viral.mp4"

Write-Host "`nDONE! Teeno crisp reels ready hain:" -ForegroundColor Green
Write-Host "  1) reel1_day1_rbi_viral.mp4"
Write-Host "  2) reel2_not_trap_viral.mp4"
Write-Host "  3) reel3_500_audit_viral.mp4"
