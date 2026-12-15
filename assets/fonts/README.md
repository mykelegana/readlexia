# Fonts

The four reading fonts offered in the app. All are licensed under the SIL Open Font Licence 1.1.
Keep each licence file next to the fonts it covers.

## Android app (use these)

`../android-assets/fonts/` holds the TTF/OTF files that Android can load. Gradle bundles that
folder into the APK (see `mobile/android/app/build/gradle`'s `sourceSets`).

| Font | Files | Source |
| --- | --- | --- |
| OpenDyslexic | OpenDyslexic-Regular.otf, OpenDyslexic-Bold.otf | github.com/antijingoist/opendyslexic (`compiled/`) |
| Lexend | Lexend-Regular.ttf, Lexend-Bold.ttf | github.com/googlefonts/lexend |
| Atkinson Hyperlegible | AtkinsonHyperlegible-Regular.ttf, AtkinsonHyperlegible-Bold.ttf | Braille Institute |

Licences: `../android-assets/licenses/`. The files are the official ones, not converted by us.
OpenDyslexic's licence reserves the name "OpenDyslexic", so never convert or modify its files.

## This folder (old web build)

The `.woff2` files here came from the old web version. Android cannot load WOFF2. They are kept only
for reference and are not used by the app.
