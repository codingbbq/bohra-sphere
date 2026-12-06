param(
  [switch]$Clean,
  [switch]$AllArchs
)

$ErrorActionPreference = "Stop"

$mobileDir = Split-Path -Parent $PSScriptRoot
$monorepoRoot = Resolve-Path (Join-Path $mobileDir "..\..")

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
      $matches = Get-ChildItem -Path $parent -Directory -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -match "(17|21)" } |
        Sort-Object Name -Descending
      foreach ($m in $matches) {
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

# 2. Locate Android SDK
$sdkCandidates = @(
  $env:ANDROID_HOME,
  $env:ANDROID_SDK_ROOT,
  "$env:LOCALAPPDATA\Android\Sdk",
  "D:\Android\Sdk",
  "C:\Android\Sdk"
) | Where-Object { $_ -and (Test-Path $_) }

if (-not $sdkCandidates -or $sdkCandidates.Count -eq 0) {
  Write-Host "`n[ERROR] Android SDK not found. Expected at $env:LOCALAPPDATA\Android\Sdk" -ForegroundColor Red
  exit 1
}

$sdkPath = (Resolve-Path $sdkCandidates[0]).Path
$env:ANDROID_HOME = $sdkPath
$env:ANDROID_SDK_ROOT = $sdkPath
$env:PATH = "$sdkPath\platform-tools;$env:PATH"
Write-Host "[2/6] Using Android SDK: $sdkPath" -ForegroundColor Green

# Trust Windows Root Certificate Store (for corporate VPN / CatoNetworks SSL inspection)
if (-not ($env:NODE_OPTIONS -match "--use-system-ca")) {
  $env:NODE_OPTIONS = ("$env:NODE_OPTIONS --use-system-ca").Trim()
}
$env:GRADLE_OPTS = "-Djavax.net.ssl.trustStoreType=WINDOWS-ROOT"

# 3. Build @bohra-sphere/shared-types so compiled dist/ is up to date
Write-Host "[3/6] Building @bohra-sphere/shared-types..." -ForegroundColor Cyan
Push-Location $monorepoRoot
try {
  pnpm --filter @bohra-sphere/shared-types build
  if ($LASTEXITCODE -ne 0) { throw "Failed to build @bohra-sphere/shared-types" }
} finally {
  Pop-Location
}

# 4. Run Expo Prebuild if android/ does not exist yet (or -Clean requested)
$androidDir = Join-Path $mobileDir "android"
$gradlewBat = Join-Path $androidDir "gradlew.bat"

Push-Location $mobileDir
try {
  if ($Clean -or -not (Test-Path $gradlewBat)) {
    Write-Host "[4/6] Generating native Android project (expo prebuild)..." -ForegroundColor Cyan
    if ($Clean) {
      npx expo prebuild --platform android --clean --no-install
    } else {
      npx expo prebuild --platform android --no-install
    }
    if ($LASTEXITCODE -ne 0) { throw "expo prebuild failed" }
  } else {
    Write-Host "[4/6] Reusing existing android/ directory (pass -Clean to regenerate)" -ForegroundColor DarkGray
  }

  # Write android/local.properties with escaped Windows SDK path
  $escapedSdk = $sdkPath.Replace("\", "\\").Replace(":", "\:")
  Set-Content -Path (Join-Path $androidDir "local.properties") -Value "sdk.dir=$escapedSdk" -Encoding ASCII

  # Ensure gradle.properties trusts Windows Root CA inside the Gradle Daemon & has sufficient heap
  $gradlePropsPath = Join-Path $androidDir "gradle.properties"
  if (Test-Path $gradlePropsPath) {
    $propsContent = Get-Content -Path $gradlePropsPath -Raw
    if ($propsContent -notmatch "trustStoreType=WINDOWS-ROOT") {
      if ($propsContent -match "org\.gradle\.jvmargs=(.*)") {
        $propsContent = $propsContent -replace "org\.gradle\.jvmargs=(.*)", 'org.gradle.jvmargs=-Xmx4096m -XX:MaxMetaspaceSize=1024m -Djavax.net.ssl.trustStoreType=WINDOWS-ROOT'
      } else {
        $propsContent += "`norg.gradle.jvmargs=-Xmx4096m -XX:MaxMetaspaceSize=1024m -Djavax.net.ssl.trustStoreType=WINDOWS-ROOT`n"
      }
      Set-Content -Path $gradlePropsPath -Value $propsContent -Encoding UTF8
    }
  }

  # 5. Compile Release APK via Gradle
  Write-Host "[5/6] Compiling standalone Release APK with Gradle (first run downloads Gradle & NDK, takes ~5-10 mins)..." -ForegroundColor Cyan
  Push-Location $androidDir
  try {
    if ($AllArchs) {
      .\gradlew.bat assembleRelease
    } else {
      # Build arm64-v8a (all modern Android phones) for 3x faster local builds & smaller APK
      .\gradlew.bat assembleRelease "-PreactNativeArchitectures=arm64-v8a"
    }
    if ($LASTEXITCODE -ne 0) { throw "Gradle assembleRelease failed" }
  } finally {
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
