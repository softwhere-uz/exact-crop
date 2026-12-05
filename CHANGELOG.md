# Changelog

## 0.1.0 (2026-12-06)

First release, and the first on npm.

Verified on Exact `f7788c9e6` (2026-12-04), with no change to the package: an iPhone 12 (iOS 27.2.1) drove the circle frame, zoom, a turn and a written round crop; an API 35 emulator drove the square frame, a dragged handle, zoom, a turn and a written crop; the web passes `verify` clean (13 tests); Linux passes its 8 tests (5 are web-only). macOS and Windows were not built. The README has screenshots from each.

- `ImageCropper`: free, original and ratio aspects, rectangular and round frames, platform pan and pinch, mouse drag, wheel zoom, corner and edge handles, keyboard, quarter turns, mirroring, zoom and reset tools.
- `exact-crop/data`: `crop()` over `storage.fs.transformImage`, and `transformOptions()`.
- Example app and tests.
