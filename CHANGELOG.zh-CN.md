---
changelogVersion: 1
plugin: "feitianbubu_tokenhub"
version: "1.0.1"
locale: "zh-CN"
---
# Changelog

## [1.0.1]

### Changed

- `hy-3d-3.6` 按腾讯 2026 年 12 月 8 日起的积分计费：单图或多视图生成几何 25、带纹理 45，8K 贴图 60，文字输入各加 5。

## [1.0.0]

### Added

- 通过 `POST /v1/videos` 使用 `hy-3d-3.0`、`hy-3d-3.1`、`hy-3d-3.6` 和 `hy-3d-express` 生成 3D 模型，支持文字、单图、多视图和草图输入。
- 在 `metadata` 里传腾讯的参数，包括 `hy-3d-3.6` 的贴图选项 `tex_res`、`tex_fmt`、`seam_less`、`bake_lighting` 和 `ao_strength`。
- 通过任务结果里的地址下载模型文件和预览图。
- 每次请求按腾讯扣除的积分数计费，对应“3D 生成单价”字段。给用户启用前先为每个模型设置价格。
