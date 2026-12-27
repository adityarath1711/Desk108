param([string]$PackageName='', [string]$Publisher='', [string]$Version='0.4.0.0')
$ErrorActionPreference='Stop'
$root=$PSScriptRoot
if(([string]::IsNullOrWhiteSpace($PackageName)) -xor ([string]::IsNullOrWhiteSpace($Publisher))){throw 'Supply both Partner Center Identity Name and Publisher, or leave both blank for development preview.'}
if(-not $PackageName){$PackageName='MailMindAI.Desk108.Preview';$Publisher='CN=Desk108-Development-Preview';$flavor='development'}else{$flavor='partner-center-candidate'}
if($PackageName -notmatch '^[A-Za-z0-9.-]{3,50}$' -or $Publisher -notmatch '^CN=.+$' -or $Publisher.Length -gt 8192){throw 'Invalid package identity. Use the exact Partner Center values.'}
if($Version -notmatch '^\d{1,5}\.\d{1,5}\.\d{1,5}\.0$' -or @($Version.Split('.')|Where-Object {[int]$_ -gt 65535}).Count -gt 0){throw 'Version must have four valid numeric parts and end in .0 for Store submission.'}
if(-not $env:RUNNER_TEMP){throw 'Set RUNNER_TEMP to an isolated build directory.'}
$work=Join-Path $env:RUNNER_TEMP ('desk108-msix-'+[Guid]::NewGuid().ToString('N'))
$stage=Join-Path $work 'stage'; $dist=Join-Path $root 'dist'
New-Item -ItemType Directory -Force $stage,$dist | Out-Null
python (Join-Path $root 'assemble.py'); if($LASTEXITCODE){throw 'Workspace assembly failed'}
$project=Join-Path $root 'App\Desk108.Store.csproj'
dotnet restore $project -r win-x64 -p:NuGetAudit=true '-p:WarningsAsErrors=NU1903%3bNU1904' --use-lock-file; if($LASTEXITCODE){throw 'Restore or dependency audit failed'}
dotnet publish $project -c Release -r win-x64 --self-contained true --no-restore -o $stage; if($LASTEXITCODE){throw 'Native host compilation failed'}
Get-ChildItem $stage -Filter '*.pdb' -File | Remove-Item
New-Item -ItemType Directory -Force (Join-Path $stage 'Assets')|Out-Null
foreach($asset in @('StoreLogo.png','Square44x44Logo.png','Square150x150Logo.png')){Copy-Item (Join-Path $root "Assets\$asset") (Join-Path $stage "Assets\$asset")}
[xml]$xml=Get-Content -Raw (Join-Path $root 'AppxManifest.template.xml');$xml.Package.Identity.Name=$PackageName;$xml.Package.Identity.Publisher=$Publisher;$xml.Package.Identity.Version=$Version
$xml.Save((Join-Path $stage 'AppxManifest.xml'))
$make=Get-ChildItem (Join-Path ${env:ProgramFiles(x86)} 'Windows Kits\10\bin') -Filter makeappx.exe -Recurse -ErrorAction SilentlyContinue|Where-Object {$_.FullName -match '\\x64\\makeappx\.exe$'}|Sort-Object FullName -Descending|Select-Object -First 1
if(-not $make){throw 'Windows SDK MakeAppx.exe (x64) not found.'}
$target=Join-Path $dist "Desk108-$Version-x64-$flavor-UNSIGNED.msix"
& $make.FullName pack /d $stage /p $target /o; if($LASTEXITCODE){throw 'MSIX packaging or validation failed'}
& $make.FullName unpack /p $target /d (Join-Path $work 'verification') /o; if($LASTEXITCODE){throw 'MSIX round-trip verification failed'}
foreach($required in @('Desk108.exe','Web\index.html','Web\docmind.html','Icons\DocMind.ico','Icons\SheetMind.ico')){if(-not(Test-Path (Join-Path $work ('verification\'+$required)))){throw "Missing package file: $required"}}
$hash=(Get-FileHash $target -Algorithm SHA256).Hash.ToLower(); "$hash  $(Split-Path -Leaf $target)" | Set-Content (Join-Path $dist 'SHA256SUMS.txt') -Encoding ascii
Copy-Item (Join-Path $root 'App\packages.lock.json') (Join-Path $dist 'packages.lock.json')
@("Unsigned $flavor MSIX; not for distribution or side-loading on a production PC.","Source: $env:GITHUB_SHA","Identity: $PackageName","Publisher: $Publisher","Native application and Store certification still require testing.")|Set-Content (Join-Path $dist 'BUILD-INFO.txt')
Write-Host "Package generated: $target"
