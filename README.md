---
translations:
  zh-CN: README.zh-CN.md
---
# Tencent TokenHub

**English** | [简体中文](README.zh-CN.md)

Generates 3D models with Tencent Hunyuan 3D on TokenHub, from text, one image, several views or a sketch.

## Channel setup

- Use a Tencent channel, or a Task Plugin channel bound to `feitianbubu_tokenhub`.
- The key is a TokenHub API Key. A key of the old Hunyuan platform (`SecretId|SecretKey`) does not work.
- Leave the API address empty to use `https://tokenhub.tencentmaas.com`. A Tencent channel still on the old Hunyuan default address is sent there too.
- Add the models you want to serve to the channel.

Tencent limits concurrent tasks per account: 3 for `hy-3d-3.0`, `hy-3d-3.1` and `hy-3d-3.6`, 1 for `hy-3d-express`.

## Models and endpoints

| Endpoint | Models |
| --- | --- |
| `POST /v1/videos` | `hy-3d-3.0`, `hy-3d-3.1`, `hy-3d-3.6`, `hy-3d-express` |

Clients poll `GET /v1/videos/{task_id}` for the result. The reply carries Tencent's `data` list, one entry per file with its `type`, `url` and `preview_image_url`.

- `prompt` is the text input. `image` is the source image, as a URL, a `data:` URL or base64. `images`, `input_reference` and `image_url` are read the same way, and only the first image is used. A multipart request may upload the image as a file instead.
- Tencent rejects a prompt sent with an image, so the prompt is dropped when an image is present, except in `Sketch` mode.
- Tencent's own parameters go in `metadata`:

| Field | Models | Meaning |
| --- | --- | --- |
| `generate_type` | 3.0, 3.1, 3.6 | `Normal` (default), `LowPoly`, `Geometry` or `Sketch`; 3.6 documents `Normal` and `Geometry` |
| `enable_pbr` | all | Generate PBR materials |
| `face_count` | 3.0, 3.1, 3.6 | Target face count |
| `polygon_type` | 3.0, 3.1 | `triangle` or `quadrilateral`, for `LowPoly` |
| `multi_view_images` | 3.0, 3.1, 3.6 | Array of `{view_type, view_image_url}` |
| `result_format` | all | One output format, such as `stl`, `usdz` or `fbx` |
| `enable_geometry` | express | Generate an untextured model |
| `face_strict_mode`, `style`, `seam_less`, `tex_res`, `tex_fmt`, `bake_lighting`, `ao_strength` | 3.6 | See Tencent's guide for `hy-3d-3.6` |

Fields a model does not take are not sent. `metadata` values may be JSON strings, as OpenAI SDKs send them. With `multi_view_images`, `hy-3d-3.6` also sends the image as the front view; `hy-3d-3.0` and `hy-3d-3.1` send the views only.

## Billing

The price table has one field, the 3D generation unit price, charged per credit.
The quantity is the number of credits Tencent deducts for the request under its [pricing](https://cloud.tencent.com/document/product/1823/130055): the credits of the generation type, plus those of each paid option in the request.
A model with a per-call price is charged that price for a request with one image and no options, and other requests in proportion to their credits.
Failed tasks are refunded.

## Example

```bash
curl https://gateway.example.com/v1/videos \
  -H "Authorization: Bearer sk-..." \
  -H "Content-Type: application/json" \
  -d '{
    "model": "hy-3d-3.6",
    "prompt": "a wooden chair",
    "image": "https://example.com/chair.png",
    "metadata": {"generate_type": "Geometry"}
  }'
```

## Limits

- Tencent keeps tasks and files for 24 hours. Download them within that time.
- Tencent's 3D post-processing models, such as retopology, texturing and format conversion, are not included.
