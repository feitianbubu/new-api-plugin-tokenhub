---
locale: zh-CN
---
# 腾讯 TokenHub

[English](README.md) | **简体中文**

通过腾讯云 TokenHub 调用混元生3D，支持文字、单图、多视图和草图生成 3D 模型。

## 渠道设置

- 使用腾讯渠道，或新建「任务插件」渠道并绑定 `feitianbubu_tokenhub`。
- 密钥填 TokenHub API Key。旧混元平台的密钥（`SecretId|SecretKey`）不能用。
- API 地址留空即使用 `https://tokenhub.tencentmaas.com`；腾讯渠道沿用旧混元默认地址时，同样发往该地址。
- 给渠道添加要提供的模型。

腾讯按账号限制并发：`hy-3d-3.0`、`hy-3d-3.1`、`hy-3d-3.6` 同时 3 个任务，`hy-3d-express` 同时 1 个。

## 模型与接口

| 接口 | 模型 |
| --- | --- |
| `POST /v1/videos` | `hy-3d-3.0`、`hy-3d-3.1`、`hy-3d-3.6`、`hy-3d-express` |

客户端轮询 `GET /v1/videos/{task_id}` 获取结果。返回里带腾讯的 `data` 列表，每个文件一项，含 `type`、`url` 和 `preview_image_url`。

- `prompt` 是文字输入。`image` 是原图，可传 URL、`data:` 地址或 base64；`images`、`input_reference`、`image_url` 同样读取，只使用第一张图。multipart 请求也可以直接上传图片文件。
- 腾讯不接受提示词和图片同时传，所以带图片时提示词会被丢弃，`Sketch` 模式除外。
- 腾讯自己的参数放在 `metadata` 里：

| 字段 | 模型 | 含义 |
| --- | --- | --- |
| `generate_type` | 3.0、3.1、3.6 | `Normal`（默认）、`LowPoly`、`Geometry` 或 `Sketch`；3.6 的文档只列了 `Normal` 和 `Geometry` |
| `enable_pbr` | 全部 | 生成 PBR 材质 |
| `face_count` | 3.0、3.1、3.6 | 目标面数 |
| `polygon_type` | 3.0、3.1 | `triangle` 或 `quadrilateral`，用于 `LowPoly` |
| `multi_view_images` | 3.0、3.1、3.6 | `{view_type, view_image_url}` 数组 |
| `result_format` | 全部 | 指定一种输出格式，如 `stl`、`usdz`、`fbx` |
| `enable_geometry` | express | 生成不带纹理的白模 |
| `face_strict_mode`、`style`、`seam_less`、`tex_res`、`tex_fmt`、`bake_lighting`、`ao_strength` | 3.6 | 见腾讯的 `hy-3d-3.6` 调用指南 |

模型不支持的字段不会发给腾讯。`metadata` 的值可以是 JSON 字符串，OpenAI SDK 就是这样传的。带 `multi_view_images` 时，`hy-3d-3.6` 会同时把图片作为正视图发出；`hy-3d-3.0` 和 `hy-3d-3.1` 只发多视图。

## 计费

价格表只有一个字段：3D 生成单价，按积分计。
用量是腾讯按其[计费规则](https://cloud.tencent.com/document/product/1823/130055)对这次请求扣除的积分数：生成类型的积分，加上请求里每个收费选项的积分。
模型配的是按次价格时，不带任何选项的单图请求按该价格收，其余请求按积分比例折算。
失败的任务会退款。

## 示例

```bash
curl https://gateway.example.com/v1/videos \
  -H "Authorization: Bearer sk-..." \
  -H "Content-Type: application/json" \
  -d '{
    "model": "hy-3d-3.6",
    "prompt": "一把木椅",
    "image": "https://example.com/chair.png",
    "metadata": {"generate_type": "Geometry"}
  }'
```

## 限制

- 腾讯只保留任务和文件 24 小时，请在此期间下载。
- 不包含腾讯的 3D 后处理模型，如智能拓扑、纹理生成、格式转换。
