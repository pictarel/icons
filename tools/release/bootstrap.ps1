<#
.SYNOPSIS
  Owner side of the npm bootstrap of the four @pictarel packages (docs/launch.md, steps 3 and 4).

.DESCRIPTION
  Windows PowerShell 5.1 or PowerShell 7. Run one step at a time, from the folder that
  holds the release candidate downloaded from the Release workflow (release-candidate/).

    check    Node and npm versions; no npm credential left in .npmrc
    verify   the release candidate: SHA256SUMS, manifest (version, dist-tag, gate), npm integrity
    publish  first publication of the pre-release under the dist-tag next (after npm login)
    trust    trusted publisher for each package, workflow release.yml, environment npm (after npm login)
    status   registry state: dist-tags, integrity, access, collaborators, trusted publishers
    logout   ends the npm session and checks that no credential is left

  Only publish and trust change anything, and only on the registry. publish refuses a
  version that is not a pre-release: 0.1.0 itself goes out through trusted publishing.
  publish is resumable: a version already on the registry with the same bytes is skipped,
  with other bytes it stops.

.EXAMPLE
  .\bootstrap.ps1 check
  .\bootstrap.ps1 verify -Dir .\release-candidate
  npm login
  .\bootstrap.ps1 publish -Dir .\release-candidate
  .\bootstrap.ps1 status
  .\bootstrap.ps1 logout
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true, Position = 0)]
  [ValidateSet('check', 'verify', 'publish', 'trust', 'status', 'logout')]
  [string]$Step,
  [string]$Dir = '.\release-candidate',
  [string]$Version = '0.1.0-rc.4',
  [string]$Tag = 'next',
  # trust only: confirms that 0.1.0 is published through the workflow within two days,
  # after which an unused trusted publisher expires.
  [switch]$SameDay
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version 3.0

# .NET resolves a relative path against the process directory, not PowerShell's location.
$Dir = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Dir)

$Packages = @('svg', 'react', 'vue', 'svelte')
$Repository = 'pictarel/icons'
$Workflow = 'release.yml'
$Environment = 'npm'
$Registry = 'https://registry.npmjs.org/'

# npm.cmd, not the npm.ps1 shim that an execution policy may block.
$npmCommand = Get-Command npm.cmd -ErrorAction SilentlyContinue
if (-not $npmCommand) { throw 'npm.cmd not found: install Node.js (which ships npm) first.' }
$NpmPath = $npmCommand.Source

function Invoke-Npm {
  # Runs npm with the console attached (prompts, browser authentication) and stops on failure.
  # Windows PowerShell 5.1 turns native stderr into terminating errors under Stop: the exit code decides.
  $ErrorActionPreference = 'Continue'
  & $NpmPath @args
  if ($LASTEXITCODE -ne 0) { throw "npm $($args -join ' ') failed (exit $LASTEXITCODE)" }
}

function Get-NpmText {
  # Runs npm quietly and returns its trimmed output, or '' when it fails (E404, not logged in).
  $ErrorActionPreference = 'Continue'
  $out = & $NpmPath @args 2>$null
  if ($LASTEXITCODE -ne 0) { return '' }
  return (($out | Out-String).Trim())
}

function Test-AtLeast([string]$have, [string]$want) {
  $h = [version](($have -replace '^v', '') -replace '-.*$', '')
  return $h -ge [version]$want
}

function Get-Integrity([string]$file) {
  $sha = [System.Security.Cryptography.SHA512]::Create()
  try { $hash = $sha.ComputeHash([System.IO.File]::ReadAllBytes($file)) } finally { $sha.Dispose() }
  return 'sha512-' + [Convert]::ToBase64String($hash)
}

function Get-Sha256([string]$file) {
  return (Get-FileHash -Algorithm SHA256 -LiteralPath $file).Hash.ToLowerInvariant()
}

function Get-Tarball([string]$pkg) {
  return Join-Path $Dir "tarballs\pictarel-$pkg-$Version.tgz"
}

function Test-NpmrcClean {
  $npmrc = Join-Path $HOME '.npmrc'
  if (-not (Test-Path -LiteralPath $npmrc)) { return $true }
  return -not (Select-String -LiteralPath $npmrc -Pattern '_authToken|_auth\s*=|_password' -Quiet)
}

function Step-Check {
  $node = (& node --version).Trim()
  $npm = Get-NpmText --version
  Write-Host "node $node, npm $npm ($NpmPath)"
  $ok = $true
  if (-not (Test-AtLeast $node '22.14.0')) { Write-Host 'Node 22.14.0 or later is required.' -ForegroundColor Red; $ok = $false }
  if (-not (Test-AtLeast $npm '11.15.0')) {
    Write-Host 'npm 11.15.0 or later is required for npm trust: npm install --global npm@11' -ForegroundColor Red
    $ok = $false
  }
  $registry = Get-NpmText config get registry
  if ($registry -ne $Registry) { Write-Host "npm registry is $registry, expected $Registry" -ForegroundColor Red; $ok = $false }
  if (Test-NpmrcClean) { Write-Host 'No npm credential in .npmrc.' }
  else { Write-Host 'An npm credential is saved in .npmrc: run npm logout first, or remove the line.' -ForegroundColor Yellow }
  $who = Get-NpmText whoami
  if ($who) { Write-Host "Logged in to npm as $who." } else { Write-Host 'Not logged in to npm.' }
  if (-not $ok) { throw 'check failed' }
  Write-Host 'check: OK' -ForegroundColor Green
}

function Step-Verify {
  $sums = Join-Path $Dir 'SHA256SUMS'
  $manifestFile = Join-Path $Dir 'release-manifest.json'
  foreach ($f in @($sums, $manifestFile)) { if (-not (Test-Path -LiteralPath $f)) { throw "$f not found: download the release-candidate artifact into $Dir" } }

  $manifest = Get-Content -LiteralPath $manifestFile -Raw | ConvertFrom-Json
  if ($manifest.version -ne $Version) { throw "release-manifest.json is version $($manifest.version), expected $Version" }
  if ($manifest.dist_tag -ne $Tag) { throw "release-manifest.json dist_tag is $($manifest.dist_tag), expected $Tag" }
  if ($manifest.publishable -ne $true) { throw "the publication gate is closed: $(@($manifest.blockers) -join '; ')" }

  $listed = @{}
  foreach ($line in Get-Content -LiteralPath $sums) {
    if ($line -notmatch '^([0-9a-f]{64})  (tarballs/[A-Za-z0-9._-]+\.tgz)$') { throw "unexpected SHA256SUMS line: $line" }
    $listed[$Matches[2]] = $Matches[1]
  }
  if ($listed.Count -ne $Packages.Count) { throw "SHA256SUMS lists $($listed.Count) files, expected $($Packages.Count)" }
  foreach ($pkg in $Packages) {
    $name = "tarballs/pictarel-$pkg-$Version.tgz"
    if (-not $listed.ContainsKey($name)) { throw "SHA256SUMS does not list $name" }
    $file = Get-Tarball $pkg
    if (-not (Test-Path -LiteralPath $file)) { throw "$file not found" }
    $have = Get-Sha256 $file
    if ($have -ne $listed[$name]) { throw "$name`: SHA-256 $have, SHA256SUMS says $($listed[$name])" }
    Write-Host "$have  $name"
    Write-Host "  npm integrity $(Get-Integrity $file)"
  }
  Write-Host 'verify: OK. Compare these SHA-256 sums with the ones the Release run and the independent verification printed.' -ForegroundColor Green
}

function Wait-Integrity([string]$spec, [string]$want) {
  # npm processes a new package before serving it: 1 min 37 s and 2 min 37 s on 2026-12-18.
  Write-Host "  waiting for the registry to serve $spec (up to ten minutes)"
  $deadline = (Get-Date).AddMinutes(10)
  do {
    $have = Get-NpmText view $spec dist.integrity
    if ($have -eq $want) { return }
    if ($have) { throw "$spec`: the registry serves other bytes ($have): stop, nothing more is published" }
    Start-Sleep -Seconds 5
  } while ((Get-Date) -lt $deadline)
  throw "$spec`: npm accepted it but does not serve it after ten minutes. Run status; once it is served, run publish again: it resumes with the next package"
}

function Assert-DistTag([string]$name) {
  # After each publication: the dist-tag names this version. npm does not document what the
  # registry does with latest on a package's very first version published under another tag:
  # it is reported, and the 0.1.0 publication through the workflow moves it.
  for ($i = 0; $i -lt 24; $i++) {
    $tags = Get-NpmText view $name dist-tags --json
    if ($tags) {
      $t = $tags | ConvertFrom-Json
      if ($t.PSObject.Properties[$Tag] -and $t.$Tag -eq $Version) {
        $latest = if ($t.PSObject.Properties['latest']) { $t.latest } else { '(none)' }
        Write-Host "  $name dist-tags: $Tag = $($t.$Tag), latest = $latest"
        return
      }
    }
    Start-Sleep -Seconds 5
  }
  throw "$name`: dist-tag $Tag does not name $Version after two minutes"
}

function Step-Publish {
  if ($Version -notmatch '-') { throw "$Version is not a pre-release: 0.1.0 and later go through the Release workflow with provenance" }
  if ($Tag -eq 'latest') { throw 'the bootstrap never publishes under latest' }
  Step-Verify
  $who = Get-NpmText whoami
  if (-not $who) { throw 'not logged in: run npm login (browser, two-factor), then this step again' }
  Write-Host "Publishing $Version under the dist-tag $Tag as $who."
  foreach ($pkg in $Packages) {
    $spec = "@pictarel/$pkg@$Version"
    $file = Get-Tarball $pkg
    $want = Get-Integrity $file
    $have = Get-NpmText view $spec dist.integrity
    if ($have) {
      if ($have -eq $want) { Write-Host "$spec is already on the registry with the same bytes: skipped"; Assert-DistTag "@pictarel/$pkg"; continue }
      throw "$spec is already on the registry with other bytes ($have): stop, nothing more is published"
    }
    Invoke-Npm publish $file --access public --tag $Tag
    Wait-Integrity $spec $want
    Assert-DistTag "@pictarel/$pkg"
    Write-Host "$spec published, integrity and dist-tag verified on the registry" -ForegroundColor Green
  }
  Write-Host 'publish: OK. Next: .\bootstrap.ps1 status' -ForegroundColor Green
}

function Step-Trust {
  if (-not $SameDay) { throw 'a trusted publisher expires if no publication goes through it within two days: run this step on the day 0.1.0 is published, with -SameDay' }
  $npm = Get-NpmText --version
  if (-not (Test-AtLeast $npm '11.15.0')) { throw "npm $npm cannot run npm trust: npm install --global npm@11" }
  $who = Get-NpmText whoami
  if (-not $who) { throw 'not logged in: run npm login (browser, two-factor), then this step again' }
  foreach ($pkg in $Packages) {
    $name = "@pictarel/$pkg"
    if (-not (Get-NpmText view $name name)) { throw "$name does not exist on the registry yet: run the publish step first" }
    Invoke-Npm trust github $name --file $Workflow --repository $Repository --environment $Environment --allow-publish --yes
  }
  foreach ($pkg in $Packages) { Write-Host "@pictarel/$pkg"; Invoke-Npm trust list "@pictarel/$pkg" }
  Write-Host "trust: OK. Each package must list GitHub Actions, $Repository, $Workflow, environment $Environment." -ForegroundColor Green
}

function Step-Status {
  $who = Get-NpmText whoami
  foreach ($pkg in $Packages) {
    $name = "@pictarel/$pkg"
    Write-Host "== $name" -ForegroundColor Cyan
    $tags = Get-NpmText view $name dist-tags --json
    if (-not $tags) { Write-Host '  not on the registry'; continue }
    Write-Host "  dist-tags $(($tags | ConvertFrom-Json | ConvertTo-Json -Compress))"
    $file = Get-Tarball $pkg
    if (Test-Path -LiteralPath $file) {
      $same = (Get-NpmText view "$name@$Version" dist.integrity) -eq (Get-Integrity $file)
      Write-Host "  $Version integrity equal to the local tarball: $same"
    }
    $provenance = Get-NpmText view $name dist.attestations.provenance --json
    Write-Host "  provenance on the latest version: $(if ($provenance -match 'predicateType') { 'yes' } else { 'no' })"
    if ($who) {
      Write-Host "  access $(Get-NpmText access get status $name)"
      Write-Host "  collaborators $(Get-NpmText access list collaborators $name --json)"
      $trusted = Get-NpmText trust list $name
      Write-Host "  trusted publishers: $(if ($trusted) { $trusted } else { 'none' })"
    }
  }
  if (-not $who) { Write-Host 'Not logged in: access, collaborators and trusted publishers need npm login.' }
}

function Step-Logout {
  if (Get-NpmText whoami) { Invoke-Npm logout }
  if (Get-NpmText whoami) { throw 'still logged in after npm logout' }
  if (-not (Test-NpmrcClean)) { throw "an npm credential is still saved in $(Join-Path $HOME '.npmrc'): remove the line" }
  Write-Host 'logout: OK. No npm session and no credential left on this machine.' -ForegroundColor Green
}

switch ($Step) {
  'check' { Step-Check }
  'verify' { Step-Verify }
  'publish' { Step-Publish }
  'trust' { Step-Trust }
  'status' { Step-Status }
  'logout' { Step-Logout }
}
