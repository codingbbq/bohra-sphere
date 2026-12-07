param(
  [switch]$Clean,
  [switch]$AllArchs
)

$ErrorActionPreference = "Stop"

$mobileDir = Split-Path -Parent $PSScriptRoot
$monorepoRoot = (Resolve-Path (Join-Path $mobileDir "..\..")).Path

Write-Host "`n=== Bohra Sphere Local Android APK Builder ===" -ForegroundColor Cyan

# 1. Locate 64-bit JDK 17 or JDK 21 (overrides legacy 32-bit Java 8 in JAVA_HOME/PATH)
function Find-ModernJdk {
  $directCandidates = @(
    "D:\AndroidStudio\jbr",
    "C:\Program Files\Android\Android Studio\jbr",
    "$env:LOCALAPPDATA\Programs\Android Studio\jbr"
  )
  foreach ($dir in $directCandidates) {
    if (Test-Path (Join-Path $dir "bin\java.exe")) {
      return $dir
    }
  }

  $parentSearchDirs = @(
    "C:\Program Files\Microsoft",
    "C:\Program Files\Eclipse Adoptium",
    "C:\Program Files\Java",
    "C:\Program Files\Zulu",
    "D:\Java"
  )
  foreach ($parent in $parentSearchDirs) {
    if (Test-Path $parent) {
      $jdkMatches = @(
        Get-ChildItem -Path $parent -Directory -ErrorAction SilentlyContinue |
          Where-Object { $_.Name -match "(17|21)" } |
          Sort-Object Name -Descending
      )
      foreach ($m in $jdkMatches) {
        if (Test-Path (Join-Path $m.FullName "bin\java.exe")) {
          return $m.FullName
        }
      }
    }
  }
  return $null
}

$jdkPath = Find-ModernJdk
if (-not $jdkPath) {
  Write-Host "`n[ERROR] Could not find a 64-bit JDK 17 or JDK 21 installation." -ForegroundColor Red
  Write-Host "Your system JAVA_HOME currently points to Java 8, whereas Android Gradle requires JDK 17 or 21." -ForegroundColor Yellow
  Write-Host "Install Microsoft OpenJDK 17 in PowerShell with:" -ForegroundColor Yellow
  Write-Host "  winget install Microsoft.OpenJDK.17" -ForegroundColor Green
  exit 1
}

$env:JAVA_HOME = $jdkPath
$env:PATH = "$jdkPath\bin;$env:PATH"
Write-Host "[1/6] Using JDK: $jdkPath" -ForegroundColor Green

# 2. Locate Android SDK (outer @(...) preserves array even when single candidate matches)
$sdkCandidates = @(
  @(
    $env:ANDROID_HOME,
    $env:ANDROID_SDK_ROOT,
    "$env:LOCALAPPDATA\Android\Sdk",
    "D:\Android\Sdk",
    "C:\Android\Sdk"
  ) | Where-Object { $_ -and (Test-Path $_) }
)

if ($sdkCandidates.Count -eq 0) {
  Write-Host "`n[ERROR] Android SDK not found. Expected at $env:LOCALAPPDATA\Android\Sdk" -ForegroundColor Red
  exit 1
}

$sdkPath = (Resolve-Path -LiteralPath $sdkCandidates[0]).Path
$env:ANDROID_HOME = $sdkPath
$env:ANDROID_SDK_ROOT = $sdkPath
$env:PATH = "$sdkPath\platform-tools;$env:PATH"
Write-Host "[2/6] Using Android SDK: $sdkPath" -ForegroundColor Green

# Trust Windows / Corporate VPN Root CAs (e.g. Cato Networks Root CA) in both Node and Java/Gradle
if (-not ($env:NODE_OPTIONS -match "--use-system-ca")) {
  $env:NODE_OPTIONS = ("$env:NODE_OPTIONS --use-system-ca").Trim()
}

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$expoCacheDir = Join-Path $mobileDir ".expo"
New-Item -ItemType Directory -Force -Path $expoCacheDir | Out-Null

# Build a merged Java cacerts keystore containing JDK default CAs + Cato/Corporate Root CAs
$jdkCacerts = Join-Path $jdkPath "lib\security\cacerts"
$customTrustStore = Join-Path $expoCacheDir "gradle-cacerts"
Copy-Item -LiteralPath $jdkCacerts -Destination $customTrustStore -Force

$corpCerts = @(
  Get-ChildItem Cert:\LocalMachine\Root, Cert:\CurrentUser\Root -ErrorAction SilentlyContinue |
    Where-Object { $_.Subject -match "Cato|Zscaler|Netskope|Fortinet|Palo Alto" } |
    Group-Object Thumbprint |
    ForEach-Object { $_.Group[0] }
)
$keytoolExe = Join-Path $jdkPath "bin\keytool.exe"
foreach ($cert in $corpCerts) {
  $cerFile = Join-Path $expoCacheDir "corp-$($cert.Thumbprint).cer"
  [System.IO.File]::WriteAllBytes($cerFile, $cert.Export([System.Security.Cryptography.X509Certificates.X509ContentType]::Cert))
  $ErrorActionPreference = "Continue"
  & $keytoolExe -importcert -noprompt -trustcacerts -alias "corp-$($cert.Thumbprint)" -file $cerFile -keystore $customTrustStore -storepass changeit 2>&1 | Out-Null
  $ErrorActionPreference = "Stop"
}

$trustStoreJvmPath = $customTrustStore.Replace("\", "/")
$env:GRADLE_OPTS = "-Djavax.net.ssl.trustStore=$trustStoreJvmPath -Djavax.net.ssl.trustStorePassword=changeit"
if ($corpCerts.Count -gt 0) {
  Write-Host "      Imported $($corpCerts.Count) corporate SSL root CA(s) (e.g. Cato Networks) into Gradle truststore" -ForegroundColor DarkGray
}

# 3. Build @bohra-sphere/shared-types so compiled dist/ is up to date
Write-Host "[3/6] Building @bohra-sphere/shared-types..." -ForegroundColor Cyan
Push-Location $monorepoRoot
try {
  $ErrorActionPreference = "Continue"
  & pnpm.cmd --filter "@bohra-sphere/shared-types" build
  if ($LASTEXITCODE -ne 0) { throw "Failed to build @bohra-sphere/shared-types" }
} finally {
  $ErrorActionPreference = "Stop"
  Pop-Location
}

# 4. Run Expo Prebuild if android/ does not exist yet (or -Clean requested)
$androidDir = Join-Path $mobileDir "android"
$gradlewBat = Join-Path $androidDir "gradlew.bat"
$savedKeystore = Join-Path $expoCacheDir "persistent-debug.keystore"
$appKeystore = Join-Path $androidDir "app\debug.keystore"

Push-Location $mobileDir
try {
  if ($Clean -and (Test-Path $appKeystore) -and -not (Test-Path $savedKeystore)) {
    Copy-Item -LiteralPath $appKeystore -Destination $savedKeystore -Force
  }

  if ($Clean -or -not (Test-Path $gradlewBat)) {
    Write-Host "[4/6] Generating native Android project (expo prebuild)..." -ForegroundColor Cyan
    $ErrorActionPreference = "Continue"
    if ($Clean) {
      & npx.cmd expo prebuild --platform android --clean --no-install
    } else {
      & npx.cmd expo prebuild --platform android --no-install
    }
    $prebuildExit = $LASTEXITCODE
    $ErrorActionPreference = "Stop"
    if ($prebuildExit -ne 0) { throw "expo prebuild failed with exit code $prebuildExit" }
  } else {
    Write-Host "[4/6] Reusing existing android/ directory (pass -Clean to regenerate)" -ForegroundColor DarkGray
  }

  # Keep signing keystore identical across -Clean rebuilds so APK updates install in-place
  if ((Test-Path $savedKeystore) -and (Test-Path (Join-Path $androidDir "app"))) {
    Copy-Item -LiteralPath $savedKeystore -Destination $appKeystore -Force
  } elseif (Test-Path $appKeystore) {
    Copy-Item -LiteralPath $appKeystore -Destination $savedKeystore -Force
  }

  # Write android/local.properties with escaped Windows SDK path (UTF-8 without BOM)
  $escapedSdk = $sdkPath.Replace("\", "\\").Replace(":", "\:")
  [System.IO.File]::WriteAllText((Join-Path $androidDir "local.properties"), "sdk.dir=$escapedSdk`n", $utf8NoBom)

  # Ensure gradle.properties uses merged SSL truststore inside Gradle Daemon, sufficient heap, & arm64-v8a
  $gradlePropsPath = Join-Path $androidDir "gradle.properties"
  if (Test-Path $gradlePropsPath) {
    $propsContent = [System.IO.File]::ReadAllText($gradlePropsPath)
    $desiredJvmArgs = "org.gradle.jvmargs=-Xmx4096m -XX:MaxMetaspaceSize=1024m -Djavax.net.ssl.trustStore=$trustStoreJvmPath -Djavax.net.ssl.trustStorePassword=changeit"
    if ($propsContent -match "org\.gradle\.jvmargs=.*") {
      $propsContent = $propsContent -replace "org\.gradle\.jvmargs=.*", $desiredJvmArgs
    } else {
      $propsContent += "`n$desiredJvmArgs`n"
    }
    if (-not $AllArchs -and ($propsContent -match "reactNativeArchitectures=")) {
      $propsContent = $propsContent -replace "reactNativeArchitectures=.*", "reactNativeArchitectures=arm64-v8a"
    }
    [System.IO.File]::WriteAllText($gradlePropsPath, $propsContent, $utf8NoBom)
  }

  # 5. Compile Release APK via Gradle
  Write-Host "[5/6] Compiling standalone Release APK with Gradle (first run downloads Gradle & NDK, takes ~5-10 mins)..." -ForegroundColor Cyan
  Push-Location $androidDir
  try {
    $ErrorActionPreference = "Continue"
    if ($AllArchs) {
      & .\gradlew.bat assembleRelease
    } else {
      # Build arm64-v8a (all modern Android phones) for 3x faster local builds & smaller APK
      & .\gradlew.bat assembleRelease "-PreactNativeArchitectures=arm64-v8a"
    }
    $gradleExit = $LASTEXITCODE
    $ErrorActionPreference = "Stop"
    if ($gradleExit -ne 0) { throw "Gradle assembleRelease failed with exit code $gradleExit" }
  } finally {
    $ErrorActionPreference = "Stop"
    Pop-Location
  }

  # 6. Copy APK to apps/mobile/bohra-sphere.apk
  $builtApk = Join-Path $androidDir "app\build\outputs\apk\release\app-release.apk"
  $targetApk = Join-Path $mobileDir "bohra-sphere.apk"

  if (-not (Test-Path $builtApk)) {
    throw "Expected APK was not found at $builtApk"
  }

  Copy-Item -Path $builtApk -Destination $targetApk -Force
  $sizeMb = [math]::Round((Get-Item $targetApk).Length / 1MB, 2)

  Write-Host "`n======================================================" -ForegroundColor Green
  Write-Host " SUCCESS! Standalone Android APK generated ($sizeMb MB):" -ForegroundColor Green
  Write-Host " $targetApk" -ForegroundColor Yellow
  Write-Host "======================================================" -ForegroundColor Green

  # Auto-install if an Android device is connected via ADB
  $adbExe = Join-Path $sdkPath "platform-tools\adb.exe"
  if (Test-Path $adbExe) {
    $adbOut = & $adbExe devices
    if ($adbOut -match "`tdevice") {
      Write-Host "`nConnected Android phone detected via USB! Installing APK..." -ForegroundColor Cyan
      & $adbExe install -r $targetApk
      Write-Host "Installed on your phone! Look for 'Bohra Sphere' in your app drawer." -ForegroundColor Green
    } else {
      Write-Host "`nTransfer '$targetApk' to your phone (WhatsApp, Google Drive, or USB File Transfer) and tap it to install." -ForegroundColor Cyan
    }
  }
} finally {
  Pop-Location
}
