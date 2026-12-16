---
translations:
  zh-CN: README.zh-CN.md
---
# Tencent TokenHub

**English** | [简体中文](README.zh-CN.md)

Generates 3D models with Tencent Hunyuan 3D on TokenHub, from text, one image, several views or a sketch, and videos with WAND-Vega.

## Channel setup

- Use a Tencent channel, or a Task Plugin channel bound to `feitianbubu_tokenhub`.
- The key is a TokenHub API Key. A key of the old Hunyuan platform (`SecretId|SecretKey`) does not work.
- Leave the API address empty to use `https://tokenhub.tencentmaas.com`. A Tencent channel still on the old Hunyuan default address is sent there too.
- Add the models you want to serve to the channel.

Tencent limits concurrent tasks per account: 3 for `hy-3d-3.0`, `hy-3d-3.1`, `hy-3d-3.6` and `hy-3d-3.6-flash`, 1 for `hy-3d-express`.

## Models and endpoints

| Endpoint | Models |
| --- | --- |
| `POST /v1/videos` | `hy-3d-3.0`, `hy-3d-3.1`, `hy-3d-3.6`, `hy-3d-3.6-flash`, `hy-3d-express`, `wand-vega-video-1.0-lite`, `wand-vega-video-1.5-pro`, `wand-vega-video-1.5-flash` |

### 3D models

Clients poll `GET /v1/videos/{task_id}` for the result. The reply carries Tencent's `data` list, one entry per file with its `type`, `url` and `preview_image_url`.

- `prompt` is the text input. `image` is the source image, as a URL, a `data:` URL or base64. `images`, `input_reference` and `image_url` are read the same way, and only the first image is used. A multipart request may upload the image as a file instead.
- Tencent rejects a prompt sent with an image, so the prompt is dropped when an image is present, except in `Sketch` mode.
- Tencent's own parameters go in `metadata`:

| Field | Models | Meaning |
| --- | --- | --- |
| `generate_type` | 3.0, 3.1, 3.6, 3.6 flash | `Normal` (default), `LowPoly`, `Geometry` or `Sketch`; 3.6 and 3.6 flash take `Normal` and `Geometry` |
| `enable_pbr` | all | Generate PBR materials |
| `face_count` | 3.0, 3.1, 3.6, 3.6 flash | Target face count |
| `polygon_type` | 3.0, 3.1 | `triangle` or `quadrilateral`, for `LowPoly` |
| `multi_view_images` | 3.0, 3.1, 3.6, 3.6 flash | Array of `{view_type, view_image_url}` |
| `result_format` | all | One output format, such as `stl`, `usdz` or `fbx` |
| `enable_geometry` | express | Generate an untextured model |
| `face_strict_mode`, `style`, `seam_less`, `tex_res`, `tex_fmt`, `bake_lighting`, `ao_strength` | 3.6, 3.6 flash | See Tencent's guides for `hy-3d-3.6` and `hy-3d-3.6-flash` |
| `render_preview` | 3.6 flash | Render a preview image, for multi-view `Geometry` |

Fields a model does not take are not sent. `metadata` values may be JSON strings, as OpenAI SDKs send them. With `multi_view_images`, `hy-3d-3.6` also sends the image as the front view; `hy-3d-3.6-flash`, `hy-3d-3.0` and `hy-3d-3.1` send the views only.

### WAND-Vega video

Clients poll `GET /v1/videos/{task_id}` for an OpenAI video object and download the video from `GET /v1/videos/{task_id}/content`.

- `prompt` is the text input; a request may also carry only media. `image` (or `input_reference`, `image_url`) is the first frame; `images` takes a first and a last frame. Images are URLs or `data:` URLs.
- `seconds` (or `duration`) is 5 by default: 4 to 15 for 1.0-lite, 4 to 30 or `-1` (the model decides) for 1.5. `resolution` is `768P` (default), `1080P`, `2K` or `4K` for 1.0-lite, and `480P`, `720P` (default), `1080P`, `2K` or `4K` for 1.5; `ratio` is one of `21:9`, `16:9`, `4:3`, `1:1`, `3:4`, `9:16`, `adaptive`. They may also go in `metadata`.
- Reference images, videos and audio go in `metadata.content` as Tencent's own `content` items, such as `{"type": "video_url", "video_url": {"url": "..."}, "role": "reference_video"}`. They are appended after the prompt and frames.
- `metadata.options` is sent as Tencent's `options`, such as `{"return_last_frame": true}`.
- 1.5-pro drafts: send a 480P draft with `metadata.options` `{"draft": true}`, then the 1080P final with `metadata.content` `[{"type": "draft_task", "draft_task": {"id": "<draft task_id>"}}]`. The id is the gateway's task id of the draft; the final goes to the draft's channel.

## Billing

### 3D models

The price table has one field, the 3D generation unit price, charged per credit.
The quantity is the number of credits Tencent deducts for the request under its [pricing](https://cloud.tencent.com/document/product/1823/130055): the credits of the generation type, plus those of each paid option in the request.
A model with a per-call price is charged that price for a request with one image and no options, and other requests in proportion to their credits.
`hy-3d-3.6-flash` is reserved credits measured before Tencent published its tiers, and settled with the credits Tencent reports on completion.
Failed tasks are refunded.

### WAND-Vega video

The price table has one field, tokens. Tencent charges tokens per second of input and output video by resolution, and for each image after the fifth.
At submit the request is reserved for its output video and images, and for 30 seconds when the model picks the length. On completion it is settled with the tokens Tencent reports, which include the input video.
A model with a per-call price is charged that price for a 5-second video at the default resolution, and other requests in proportion to their tokens.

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

- Tencent keeps 3D tasks and files for 24 hours, and WAND-Vega video links for 12 hours. Download them within that time.
- Tencent's 3D post-processing models, such as retopology, texturing and format conversion, are not included.
