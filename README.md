# Hangul Typer

**English** | [한국어](README.ko.md)

A free Figma plugin that turns a text layer into a typing animation with a blinking cursor, written as native Figma Motion keyframes.
Korean text is typed the way a real keyboard composes it, one consonant and vowel at a time.

![Demo](docs/demo.gif)

```
ㅋ → 크 → 클 → 크리 → 크릿 → 크리스 → … → 크리스마스 집꾸미기
```

## Why I built this

I was building a scene where text gets typed into a search bar, and I felt a typing motion would make it more dynamic.
The only way to do it was by hand: a white mask rectangle and a cursor, keyframed letter by letter.
Every time I changed the font or the copy, the letter widths changed, so the cursor and mask drifted out of place and I had to start over.

I needed a tool that finishes this in one click and re-fits it just as quickly.

## What makes it different

Before building, I looked at about ten typing plugins on the Figma Community (December 2026).
Most of them build prototype components connected with delays, which don't fit a Motion timeline or a video export.
I couldn't find one that types Korean the way it is actually composed on a keyboard.

| | Hangul Typer |
|-|-|
| Korean input | Shows each composition step, including the moment a final consonant jumps to the next syllable (클 → 크리) |
| Output | Native Figma Motion keyframes, editable without the plugin |
| Original text | Stays as a single layer, so fonts, colors, and mixed styles are kept |
| Background | Works on photos and gradients (uses a clipping frame, not a mask rectangle) |
| Editing | Changed the font or copy? Select it and click **Re-fit** |
| Cost | Free, open source, no network access |

## Features

- **Input mode**: Hangul composition / One character at a time
- **Speed**: 0.5x, 1x, 1.5x, 2x
- **Options**: Human-like rhythm, Show cursor, Hide cursor when done

That's all on purpose. I wanted this to be a one-click task, so I kept it as simple as possible: only the basic choices remain, and everything else is fixed to sensible defaults.

## How to use

1. Select a single-line text layer inside a frame.
2. Run the plugin, choose a mode and speed, and click **Apply**.
3. Play it in the Motion timeline. The timeline is extended automatically if it's too short.
4. If you change the font or copy later, select the generated group and click **Re-fit**.

> The plugin UI is in Korean.

## Install (development build)

1. Download this repository (Code → Download ZIP) and unzip it.
2. In the **Figma desktop app**, go to Plugins → Development → **Import plugin from manifest…** and choose `manifest.json`.
3. Run it from Plugins → Development → Hangul Typer.

## How it works

```
Typing - 크리스마스 집꾸미기   (frame, placed where the text was)
├─ Reveal area                (clipping frame, its width is keyframed to reveal letters)
│  └─ Original text           (untouched)
├─ Composing ㅋ, 클, …         (in-progress syllables, opacity keyframes)
└─ Cursor                     (position X and opacity keyframes)
```

- The plugin measures how wide each part of the text is, using the layer's own font, size, and letter spacing.
- For Korean, each syllable is split into keystrokes (initial consonant, vowel, final consonant). The in-progress syllable is shown as a separate small layer until it is complete.
- All keyframes use hold easing, so each step snaps into place like real typing.

## Limitations

- Single-line text only. For multiple lines, split them into separate text layers.
- Rotated text and text inside component instances are not supported. Detach the instance first.
- The Figma Motion API is still in beta, so a Figma update may change how this works.
- Figma's MP4 export may require a paid plan depending on resolution and frame rate.

## Roadmap

- Multi-line text
- Backspace / retype effect

## License

MIT
