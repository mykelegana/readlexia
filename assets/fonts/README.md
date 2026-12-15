# Fonts kept from the web version

These font files were used by the old web app (preserved in git tag `web-v1-final`).
They are kept here so the Android app can reuse the same typefaces. All three are
licensed under the SIL Open Font License 1.1; each licence file must ship with the font.

| Font | Files here | Format | Licence file |
|---|---|---|---|
| OpenDyslexic | `OpenDyslexic-Regular.woff2`, `OpenDyslexic-Bold.woff2` | WOFF2 | `OFL-OpenDyslexic.txt` |
| Lexend | `lexend-latin-400-normal.woff2`, `-600-`, `-700-` | WOFF2 | `OFL-Lexend.txt` |
| Atkinson Hyperlegible | `AtkinsonHyperlegible-Regular.ttf`, `AtkinsonHyperlegible-Bold.ttf` | TTF | `OFL-AtkinsonHyperlegible.txt` |

## Before using them in the Android app

- **Android cannot load WOFF2 fonts.** React Native on Android needs `.ttf` or `.otf`
  files. Only the Atkinson Hyperlegible files can be used as they are.
- **OpenDyslexic has a Reserved Font Name** ("OpenDyslexic", see the second line of
  `OFL-OpenDyslexic.txt`). Converting the WOFF2 file ourselves could count as a
  "Modified Version" under the OFL, which may not use that name. Download the official
  TTF/OTF release from the OpenDyslexic project instead of converting.
- The Lexend files here are the Latin subset only. Get the full TTF release from the
  Lexend project for the app.
