#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
web=extension-safari
version="$(plutil -extract version raw "$web/manifest.json")"
mkdir -p .cache
stage="$(mktemp -d "$PWD/.cache/bewly-app.XXXXXX")"
app="$stage/BewlyCat Safari.app"
ext="$app/Contents/PlugIns/BewlyCat.appex"
mkdir -p "$app/Contents/"{Resources,MacOS} "$ext/Contents/MacOS"
ditto "$web" "$ext/Contents/Resources"
cp LICENSE "$app/Contents/Resources/LICENSE.txt"

make_info() {
    local info="$1/Contents/Info.plist"
    plutil -create xml1 "$info"
    plutil -insert CFBundleIdentifier -string "$2" "$info"
    plutil -insert CFBundlePackageType -string "$3" "$info"
    plutil -insert CFBundleExecutable -string "$4" "$info"
    plutil -insert CFBundleName -string "$4" "$info"
    plutil -insert CFBundleDisplayName -string "$4" "$info"
    plutil -insert CFBundleShortVersionString -string "$version" "$info"
    plutil -insert CFBundleVersion -string '3' "$info"
    plutil -insert CFBundleInfoDictionaryVersion -string '6.0' "$info"
    plutil -insert CFBundleDevelopmentRegion -string 'zh_CN' "$info"
    plutil -insert CFBundleSupportedPlatforms -json '["MacOSX"]' "$info"
    plutil -insert LSMinimumSystemVersion -string '15.0' "$info"
}
make_info "$app" local.bewlycat.safari APPL 'BewlyCat Safari'
make_info "$ext" local.bewlycat.safari.extension 'XPC!' BewlyCat
plutil -insert LSUIElement -bool YES "$app/Contents/Info.plist"
plutil -insert CFBundleIconFile -string BewlyCat.icns "$app/Contents/Info.plist"
plutil -insert NSExtension -json '{"NSExtensionPointIdentifier":"com.apple.Safari.web-extension","NSExtensionPrincipalClass":"BewlyCatHandler"}' "$ext/Contents/Info.plist"
plutil -insert NSHumanReadableDescription -string '为哔哩哔哩网页版提供首页、播放器与收藏夹增强。' "$ext/Contents/Info.plist"
icons="$stage/BewlyCat.iconset"
mkdir -p "$icons"
for px in 16 32 128 256 512; do
    sips -z "$px" "$px" assets/icon-512.png --out "$icons/icon_${px}x${px}.png" >/dev/null
    if [[ "$px" -lt 512 ]]; then
        sips -z "$((px*2))" "$((px*2))" assets/icon-512.png --out "$icons/icon_${px}x${px}@2x.png" >/dev/null
    fi
done
iconutil -c icns "$icons" -o "$app/Contents/Resources/BewlyCat.icns"
xcrun clang -Os -fobjc-arc -mmacosx-version-min=15.0 -framework Cocoa -framework SafariServices local-macos/Launcher.m -o "$app/Contents/MacOS/BewlyCat Safari"
xcrun clang -Os -fobjc-arc -mmacosx-version-min=15.0 -fapplication-extension -Wl,-e,_NSExtensionMain -framework Foundation -framework SafariServices local-macos/Handler.m -o "$ext/Contents/MacOS/BewlyCat"
ent="$stage/entitlements.plist"
plutil -create xml1 "$ent"
/usr/libexec/PlistBuddy -c 'Add :com.apple.security.app-sandbox bool true' "$ent"
/usr/libexec/PlistBuddy -c 'Add :com.apple.security.network.client bool true' "$ent"
codesign --force --sign - --timestamp=none --entitlements "$ent" "$ext"
/usr/libexec/PlistBuddy -c 'Delete :com.apple.security.network.client' "$ent"
codesign --force --sign - --timestamp=none --entitlements "$ent" "$app"
codesign --verify --deep --strict --verbose=2 "$app"
echo "$app"
