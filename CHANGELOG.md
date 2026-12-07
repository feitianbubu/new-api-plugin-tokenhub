---
changelogVersion: 1
plugin: "feitianbubu_tokenhub"
version: "1.0.1"
locale: "en"
translations:
  zh-CN: CHANGELOG.zh-CN.md
---
# Changelog

## [1.0.1]

### Changed

- `hy-3d-3.6` follows the credits Tencent charges from December 8, 2026: 25 for geometry and 45 for a textured model from one image or several views, 60 with an 8K texture, and 5 more when the input is text.

## [1.0.0]

### Added

- Generate 3D models with `hy-3d-3.0`, `hy-3d-3.1`, `hy-3d-3.6` and `hy-3d-express` through `POST /v1/videos`, from text, one image, several views or a sketch.
- Pass Tencent's parameters in `metadata`, including the `hy-3d-3.6` texture options `tex_res`, `tex_fmt`, `seam_less`, `bake_lighting` and `ao_strength`.
- Download the model files and the preview image from the URLs in the task result.
- Each request is charged by the credits Tencent deducts for it, under the 3D generation unit price. Set a price for each model before you enable it for users.
