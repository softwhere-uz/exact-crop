# exact-crop

An image cropper for [Expo Exact](https://github.com/expo/exact), written in Contract alone, with no native code. Every Exact host draws it: Android, iOS, macOS, the web, Windows and Linux. `exact-crop/data` then writes the cropped file with the platform's own decoder and encoder (`storage.fs.transformImage`).

[![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

- **`ImageCropper`**: the picture under a frame. What is in the frame is kept.
- **`crop()`** in `exact-crop/data`: writes it, and answers the written path.

## Features

- **Shapes.** Free, the picture's own, or any ratio (`"4:3"`), with a rectangular or round frame.
- **Gestures.** Pan, pinch, double tap, momentum and bounce are the platform's, since the picture is in a zoomable scroller. A mouse drags the picture, a wheel zooms about the pointer, and a trackpad pinches.
- **Handles.** Four corners, and four edges when the shape is free. A locked shape stays locked. When a handle is let go, the frame grows back to the stage's size around what it keeps.
- **Quarter turns and mirroring**, which move the kept part with the picture.
- **Keyboard.** The arrows move the picture or the focused handle (Shift for bigger steps), plus and minus zoom.
- **Accessibility.** Each handle is a slider with its name and the crop's size as its value, which a screen reader can adjust (a corner moves sideways, an edge its own way). No screen reader was tried by hand. The picture is a labelled group. The tools are labelled buttons, 48 points. The shade and grid are hidden from screen readers.
- **No words of its own.** Every label comes from your `CropStrings`.
- **Light and dark** through platform colour roles; the shade over the photo is black in both.
- **Right to left.** The tools follow the page's direction. The stage does not mirror, since a photo has no reading direction.
- **No motion of its own**, so nothing to reduce: the frame changes at once, and the scroller's momentum is the platform's.

Filters, drawing and free rotation are not in 0.1.0.

## Platform support

What was run for 0.1.0, with the example on Exact `f7788c9e6` (`expo/exact` main, 2026-12-04):

| Host | Status |
| --- | --- |
| iOS | **Run on an iPhone 12 (iOS 27.2.1)**, a development build made on Linux, driven through XCUITest: the circle frame, zoom in, a quarter turn, then Crop: `crop()` wrote the round crop with iOS's encoder and the example showed it. |
| Android | **Run on an API 35 emulator (x86_64)**, driven by hand through adb: the square frame, a corner handle dragged by touch, zoom in, a quarter turn, then Crop: the written file matched the frame. Exact's own `test android` was not run: from WSL it could not drive this emulator, which runs on the Windows side. |
| Web | `bun exact.mjs verify` clean: 13 tests, light and dark, two widths, the accessibility tree, the largest text size and `contract verify` (0 findings). |
| Linux | The host builds; 8 tests pass headless, and the other 5 (pinch, wheel, keys, mouse drag and the written file) are web-only. The circle frame was looked at in a screenshot. |
| macOS, Windows | Not built, not run. |

The package has no native code, so hosts that were not run draw the same Contract as those that were. That is an expectation, not a test.

| iPhone: circle | iPhone: the written crop | Android: square, handle dragged | Android: the written crop |
| --- | --- | --- | --- |
| <img src=\"docs/screenshots/ios-circle.png\" width=\"200\"> | <img src=\"docs/screenshots/ios-cropped.png\" width=\"200\"> | <img src=\"docs/screenshots/android-square.png\" width=\"200\"> | <img src=\"docs/screenshots/android-cropped.png\" width=\"200\"> |

| Web | Linux (headless) |
| --- | --- |
| <img src=\"docs/screenshots/web.png\" width=\"200\"> | <img src=\"docs/screenshots/linux-circle.png\" width=\"200\"> |

What each host can do:

| | Android | iOS | macOS | Web | Windows | Linux |
| --- | --- | --- | --- | --- | --- | --- |
| Cropper | yes | yes | yes | yes | yes | yes |
| Pinch | touch | touch | trackpad | touch, trackpad | touch, trackpad | trackpad (Control-wheel) |
| Keys | no ¹ | yes | yes | yes | yes | yes |
| `crop()` writes | JPEG, PNG, WebP | JPEG, PNG, HEIC | JPEG, PNG, HEIC | PNG, and JPEG and WebP where the browser does | no ² | no ² |

¹ Exact hands keys only to a focused text field on Android.
² Exact has no image transform on Windows and Linux yet: `crop()` rejects with `code` `"unsupported"`. The cropper works and its `change` still says the rect, so an app can keep the original with the rect, or have a server crop it. Linux also draws no JPEG, so a photo to crop there is a PNG.

## Compatibility

| exact-crop | Exact |
| --- | --- |
| 0.1.0 | Built and tested against `expo/exact` main at `f7788c9e6` (December 2026). The moves from `82be4bdc` and `e2a98fb3` needed no change to the package. |

Exact has no releases yet, so the package names the commit it was tested on.

## Installation

```sh
bun add exact-crop
```

## Quick start

`app.ts`:

```ts
import type { Answer, Result, Sources } from './app.contract.d.ts';
import { crop } from 'exact-crop/data';

export const grants = 'fs.read app:/tmp\nfs.write app:/tmp';

const sources: Sources = {
  cropPicture: async ([src, rect], _store, storage): Promise<Result<'cropPicture'>> => {
    try {
      return { path: await crop(storage, src, rect, { width: 800, format: 'jpeg' }), code: '' };
    } catch (error) {
      return { path: '', code: (error as { code?: string }).code ?? 'failed' };
    }
  },
};
export const answer: Answer = (source, args, store, storage, native) => sources[source](args, store, storage, native);
```

`app.contract`:

```contract
use ImageCropper, CropRect, CropStrings from "exact-crop"

shape Cropped
  path: string
  code: string

fn words(): CropStrings = CropStrings(picture=t("picture"), size=t("size", width="{width}", height="{height}"), topLeft=t("topLeft"), top=t("top"), topRight=t("topRight"), right=t("right"), bottomRight=t("bottomRight"), bottom=t("bottom"), bottomLeft=t("bottomLeft"), left=t("left"), rotateLeft=t("rotateLeft"), rotateRight=t("rotateRight"), flip=t("flip"), zoomIn=t("zoomIn"), zoomOut=t("zoomOut"), reset=t("reset"))

component App
  mutation cropped as shape Cropped
  state photo = ""
  state rect = CropRect(x=0, y=0, width=0, height=0, rotate=0, flip=false, pictureWidth=0, pictureHeight=0)
  state problem = ""
  action pick
    showPicker("photo")
  action took(files: Picked[])
    photo = match files.at(0) { case some(f) => f.path, case none => photo }
  action changed(r: CropRect)
    rect = r
  action unreadable(why: string)
    problem = why
  action save
    send cropped = cropPicture(photo, rect)
  view
    main width="100%" height="100%" display="flex" flex-direction="column"
      input type="file" id="photo" accept="image/*" display="none" change=took aria-label=t("choose")
      button press=pick
        text t("choose")
      if photo != ""
        ImageCropper(id="crop", src=photo, aspect="1:1", shape="circle", minSize=128, start=none, strings=words(), tools=["rotate", "flip", "zoom", "reset"], change=changed, failed=unreadable)
        button press=save buttonStyle="filled"
          text t("save")
      match cropped
        case some(r)
          image r.path alt=t("cropped") width=120 height=120 border-radius=60
        case none
          text ""
```

The strings are in [`example/strings/en.json`](example/strings/en.json). The cropper is `flex=1` with no height of its own: put it in a column with a height, and give it at least about 160 points each way.

A picture is a file the host can read: a pick (`app:/tmp/picked/…`), or a download saved under `app:/`. `crop()` takes only `app:/` files, as `transformImage` does.

## `ImageCropper`

Contract components have no optional props: pass every one.

| Prop | Type | Meaning |
| --- | --- | --- |
| `id` | `string` | Begins every `testId`, and the scroller's `id` (`<id>-picture`). One per screen. |
| `src` | `string` | The picture. A new one starts over (at `start`). |
| `aspect` | `string` | `"free"`, `"original"`, or a ratio as `"4:3"`. Text that is no ratio is free. A change reframes about the same middle. |
| `shape` | `string` | `"rect"` or `"circle"`. A circle is always 1:1, whatever `aspect` says. The file written is the square around it, since most formats have no transparency: round it where you show it. |
| `minSize` | `number` | The fewest picture pixels on a side. It ends the zoom and the handles. A picture smaller than it has no zoom. |
| `start` | `option<CropRect>` | Where to open: a rect `change` sent before, to edit it again. `none` opens at the largest crop, in the middle. Under a locked aspect, a rect of another shape is cut to it about its middle. It is read when a picture loads, not after. |
| `strings` | `CropStrings` | Every word. |
| `tools` | `string[]` | The buttons under the stage, in this order: `"rotate"` (two buttons), `"flip"`, `"zoom"` (two), `"reset"`. `[]` draws no bar. |

| Event | Payload | When |
| --- | --- | --- |
| `change` | `CropRect` | Once when the picture is first framed, then on every move: throughout a pan, a pinch and a wheel, and when a handle is let go. |
| `failed` | `string` | The picture did not load, with the host's reason (for logs: it is not in the person's language). |

### `CropRect`

Whole pixels of the picture as it stands after its turn and mirroring.

| Field | Meaning |
| --- | --- |
| `x`, `y`, `width`, `height` | What is kept, inside the picture. |
| `rotate` | Clockwise degrees: 0, 90, 180 or 270. |
| `flip` | Whether left and right are mirrored, after the turn. A vertical mirroring is this and 180 degrees. |
| `pictureWidth`, `pictureHeight` | The turned picture's size. |

### `CropStrings`

| Field | Says |
| --- | --- |
| `picture` | The picture. |
| `size` | The crop's size, with `{width}` and `{height}` in it. A strings table asks for its placeholders, so pass them through: `t("size", width="{width}", height="{height}")`. |
| `topLeft`, `top`, `topRight`, `right`, `bottomRight`, `bottom`, `bottomLeft`, `left` | Each handle. |
| `rotateLeft`, `rotateRight`, `flip`, `zoomIn`, `zoomOut`, `reset` | Each tool. |

### Functions

- `cropRatio(aspect, shape, width, height): number`: width over height for an aspect, 0 for free.
- `cropSizeText(size, width, height): string`: `size` with its numbers in it.

`CropBox` is the box record the component keeps.

### Keys

| Focus | Key | Does |
| --- | --- | --- |
| The picture | Arrows | Move the frame over the picture that way, 8 points; with Shift, 40. |
| The picture | `+`, `-` | Zoom. |
| A handle | Arrows | Move it 8 points; with Shift, 32. A locked corner keeps its shape. |

### Test ids

`<id>`, `<id>-stage`, `<id>-picture` (the scroller), `<id>-image`, `<id>-frame`, `<id>-top-left` and the other handles, `<id>-tools`, `<id>-rotate-left`, `<id>-rotate-right`, `<id>-flip`, `<id>-zoom-out`, `<id>-zoom-in`, `<id>-reset`.

```contract-test
tap "crop-picture" pinch 2
tap "crop-top-left" drag 40 40
tap "crop-picture" drag 30 0 mouse
```

### Limits

- On Android a quick pinch can land toward the top left of where it was pinched: two injected fingers zooming a 1200 by 900 picture about its middle landed at 221, 166 where 240, 180 is exact, and Exact's `agent android` pinch lands further off. The likely cause, from reading Exact and not confirmed, is that a move is ended at the last drawn frame's extent.
- A component that owns a task cannot be used in a data-sized `for` or a virtualized list.
- The picture is measured by the host's image decoder, which draws it upright. Where a host draws a photo's EXIF orientation differently from its `transformImage`, the two would disagree. Photos with an EXIF rotation were not tested for 0.1.0, and nor were photos from a camera's full size.
- While a new `src` loads the tools and the frame are gone, and the last `change` is still the picture's before: an app that saves clears its rect when it changes `src`.

## `exact-crop/data`

### `crop(storage, src, rect, options?): Promise<string>`

Writes what `rect` keeps of `src` and resolves to the written path. A data module is handed its `storage` with each request, so it is the first argument.

| Option | Type | Meaning |
| --- | --- | --- |
| `width` | `number` | The most pixels across; the height follows. A smaller crop is not enlarged. |
| `format` | `"jpeg"` (or `"jpg"`), `"png"`, `"webp"`, `"heic"` | Unsaid, the source's own where the host writes it, else JPEG. |
| `quality` | `number` | 0 to 1. The host's 0.9 unsaid. |
| `metadata` | `"keep"`, `"no-location"`, `"none"` | What to keep of the photo's EXIF. The host's `keep` unsaid, so a shared photo keeps its GPS position: pass `"no-location"` or `"none"` before uploading. |
| `to` | `string` | The `app:/` file to write; its folder is made. Unsaid, one under `app:/tmp/exact-crop` named after the source and the crop, so the same crop is the same file and another crop is another name (an `image` showing it is never stale). Replace a source in place and you need a `to` of your own. A name with no extension gains the format's. |

It needs the grants `fs.read` on `src` and `fs.read` and `fs.write` on the folder written (`app:/tmp` for the default). It rejects with a `TypeError` for a wrong argument, else with `transformImage`'s error and its `code`: `unsupported`, `denied`, `outside`, `too-large`, `undecodable`, `failed`, `timeout`.

### `transformOptions(rect, options?)`

The `transformImage` options `crop` passes, for an app that calls it itself.

## Example

[`example/`](example) crops a sample picture, or one that is picked, in four shapes, in English and Arabic.

```sh
cd example
EXACT=/path/to/exact bun exact.mjs --help   # links the checkout
bun tools/pack-package.mjs                  # packs and installs this package
bun exact.mjs web
bun exact.mjs verify
```

## Development

```sh
bun test test/                              # the data module
cd example && bun tools/pack-package.mjs && bun exact.mjs verify
```

## Licence

MIT, © softwhere.uz
