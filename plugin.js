export const meta = {
  apiVersion: 1,
  key: "feitianbubu_tokenhub",
  name: "Tencent TokenHub",
  icon: "Hunyuan.Color",
  description: {
    en: "Tencent TokenHub Hunyuan 3D generation from text, images, multiple views or sketches, and WAND-Vega video generation",
    zh: "腾讯 TokenHub 混元生3D（文生、图生、多视图与草图）与 WAND-Vega 视频生成",
  },
  version: "1.2.1",
  author: { name: "feitianbubu", url: "https://github.com/feitianbubu" },
  website: "https://cloud.tencent.com/document/product/1823/137181",
  baseUrl: "https://tokenhub.tencentmaas.com",
  allowedHosts: ["tokenhub.tencentmaas.com"],
  keyHint: { en: "TokenHub API Key", zh: "TokenHub API Key" },
  channelTypes: [23], // Tencent-type channels reach TokenHub with the same API key
  models: ["hy-3d-3.0", "hy-3d-3.1", "hy-3d-3.6", "hy-3d-3.6-flash", "hy-3d-express", "wand-vega-video-1.0-lite", "wand-vega-video-1.5-pro", "wand-vega-video-1.5-flash"],
  fetchMode: "per_task",
  usageSchema: {
    credits: {
      type: "number",
      unit: "credit",
      description: { en: "3D generation unit price", zh: "3D 生成单价" },
    },
  },
  usageExamples: [
    { label: "Normal", facts: { credits: 20 } },
    { label: "Geometry", facts: { credits: 15 } },
    { label: "Normal + PBR", facts: { credits: 30 } },
    { label: "Multi-view + PBR", facts: { credits: 40 } },
  ],
  usageProfiles: [
    {
      models: ["hy-3d-3.6"],
      schema: {
        credits: {
          type: "number",
          unit: "credit",
          description: { en: "3D generation unit price", zh: "3D 生成单价" },
        },
      },
      examples: [
        { label: "Image · textured 2K/4K", facts: { credits: 45 } },
        { label: "Image · textured 8K", facts: { credits: 60 } },
        { label: "Image · geometry", facts: { credits: 25 } },
        { label: "Text · textured 2K/4K", facts: { credits: 50 } },
        { label: "Text · textured 8K", facts: { credits: 65 } },
        { label: "Text · geometry", facts: { credits: 30 } },
      ],
    },
    {
      models: ["hy-3d-3.6-flash"],
      schema: {
        credits: {
          type: "number",
          unit: "credit",
          description: { en: "3D generation unit price", zh: "3D 生成单价" },
        },
      },
      examples: [
        { label: "Image · textured", facts: { credits: 25 } },
        { label: "Text · textured", facts: { credits: 30 } },
        { label: "Text · geometry", facts: { credits: 15 } },
      ],
    },
    {
      models: ["hy-3d-express"],
      schema: {
        credits: {
          type: "number",
          unit: "credit",
          description: { en: "3D generation unit price", zh: "3D 生成单价" },
        },
      },
      examples: [
        { label: "Standard", facts: { credits: 15 } },
        { label: "PBR", facts: { credits: 25 } },
      ],
    },
    {
      models: ["wand-vega-video-1.0-lite"],
      schema: {
        tokens: {
          type: "number",
          unit: "token",
          description: { en: "Video generation tokens", zh: "视频生成 tokens" },
        },
      },
      examples: [
        { label: "768P · 1s", facts: { tokens: 37500 } },
        { label: "1080P · 1s", facts: { tokens: 50000 } },
        { label: "2K · 1s", facts: { tokens: 62500 } },
        { label: "4K · 1s", facts: { tokens: 75000 } },
      ],
    },
    {
      models: ["wand-vega-video-1.5-pro"],
      schema: {
        tokens: {
          type: "number",
          unit: "token",
          description: { en: "Video generation tokens", zh: "视频生成 tokens" },
        },
      },
      examples: [
        { label: "480P · 1s", facts: { tokens: 60600 } },
        { label: "720P · 1s", facts: { tokens: 118800 } },
        { label: "1080P · 1s", facts: { tokens: 258700 } },
        { label: "2K · 1s", facts: { tokens: 637000 } },
        { label: "4K · 1s", facts: { tokens: 700700 } },
      ],
    },
    {
      models: ["wand-vega-video-1.5-flash"],
      schema: {
        tokens: {
          type: "number",
          unit: "token",
          description: { en: "Video generation tokens", zh: "视频生成 tokens" },
        },
      },
      examples: [
        { label: "480P · 1s", facts: { tokens: 44200 } },
        { label: "720P · 1s", facts: { tokens: 89500 } },
        { label: "1080P · 1s", facts: { tokens: 134200 } },
        { label: "2K · 1s", facts: { tokens: 161000 } },
        { label: "4K · 1s", facts: { tokens: 193200 } },
      ],
    },
  ],
  protocols: ["openai_video"],
};

const TOKENHUB_URL = "https://tokenhub.tencentmaas.com";

const PARAMS = {
  pro: ["generate_type", "enable_pbr", "face_count", "result_format", "polygon_type", "multi_view_images"],
  express: ["enable_pbr", "result_format", "enable_geometry"],
  v36: [
    "generate_type",
    "enable_pbr",
    "face_count",
    "face_strict_mode",
    "style",
    "seam_less",
    "tex_res",
    "tex_fmt",
    "bake_lighting",
    "ao_strength",
    "result_format",
    "multi_view_images",
  ],
};
PARAMS.v36flash = PARAMS.v36.concat("render_preview");
// SDK clients send metadata values as strings.
const JSON_PARAMS = ["multi_view_images", "enable_pbr", "face_count", "enable_geometry", "face_strict_mode", "seam_less", "bake_lighting", "ao_strength", "render_preview"];

const PRO_TYPE_CREDITS = { LowPoly: 25, Geometry: 15, Sketch: 25 };

// tokens: per second of input and output video, keyed by the resolutions the model takes;
// see https://cloud.tencent.com/document/product/1823/130055
// The reservation only needs to be close: completion settles with the tokens Tencent reports.
const VEGA_MODELS = {
  "wand-vega-video-1.0-lite": {
    tokens: { "768P": 37500, "1080P": 50000, "2K": 62500, "4K": 75000 },
    defaultResolution: "768P",
    maxDuration: 15,
    autoDuration: false,
    freeImages: 5,
    imageTokens: 15000,
  },
  "wand-vega-video-1.5-pro": {
    tokens: { "480P": 60600, "720P": 118800, "1080P": 258700, "2K": 637000, "4K": 700700 },
    defaultResolution: "720P",
    maxDuration: 30,
    autoDuration: true,
  },
  "wand-vega-video-1.5-flash": {
    tokens: { "480P": 44200, "720P": 89500, "1080P": 134200, "2K": 161000, "4K": 193200 },
    defaultResolution: "720P",
    maxDuration: 30,
    autoDuration: true,
  },
};
const VEGA_MIN_DURATION = 4;
const VIDEO_STATUSES = { NOT_START: "queued", SUBMITTED: "queued", QUEUED: "queued", IN_PROGRESS: "in_progress", SUCCESS: "completed", FAILURE: "failed" };
const ARTIFACT_MIME_TYPES = { glb: "model/gltf-binary", video: "video/mp4" };
const VEGA_RATIOS = ["21:9", "16:9", "4:3", "1:1", "3:4", "9:16", "adaptive"];

function trimmed(value) {
  return String(value || "").trim();
}

// A Tencent-type channel without an address has the old Hunyuan one, which takes SecretId keys only.
function apiRoot(ctx) {
  const baseUrl = trimmed(ctx.baseUrl);
  return !baseUrl || /^https?:\/\/hunyuan\.tencentcloudapi\.com\/?$/i.test(baseUrl) ? TOKENHUB_URL : baseUrl;
}

function family(model) {
  if (vegaModel(model)) return "vega";
  const name = trimmed(model).toLowerCase();
  if (name.includes("express")) return "express";
  if (name.includes("3.6")) return name.includes("flash") ? "v36flash" : "v36";
  return "pro";
}

function enabled(value) {
  return value !== undefined && value !== false;
}

function vendorParams(metadata, kind) {
  const params = {};
  for (const key of PARAMS[kind]) {
    let value = metadata[key];
    if (value === undefined || value === null || (typeof value === "string" && !value.trim())) continue;
    if (typeof value === "string" && JSON_PARAMS.includes(key)) {
      try {
        value = JSON.parse(value);
      } catch (e) {
        throw new Error("metadata." + key + " must be a JSON value");
      }
    }
    params[key] = value;
  }
  return params;
}

function requestCredits(kind, body) {
  if (kind === "express") return 15 + (enabled(body.enable_pbr) ? 10 : 0);
  const text = body.prompt && !body.image_url && !body.image_base64 && !body.multi_view_images;
  if (kind === "v36flash") {
    // Measured before Tencent published flash tiers; completion settles on the credits Tencent reports.
    return (body.generate_type === "Geometry" ? 10 : 25) + (text ? 5 : 0);
  }
  if (kind === "v36") {
    // Several views cost the same as one image. Tencent's tex_res defaults to 4k.
    const textured = trimmed(body.tex_res).toLowerCase() === "8k" ? 60 : 45;
    return (body.generate_type === "Geometry" ? 25 : textured) + (text ? 5 : 0);
  }
  const generateType = body.generate_type;
  let credits = PRO_TYPE_CREDITS[generateType] || 20;
  if (body.multi_view_images) credits += 10;
  // Tencent ignores enable_pbr for Geometry and face_count for LowPoly.
  if (enabled(body.enable_pbr) && generateType !== "Geometry") credits += 10;
  if (body.face_count !== undefined && generateType !== "LowPoly") credits += 10;
  if (body.result_format) credits += 5;
  return credits;
}

function vegaModel(model) {
  return VEGA_MODELS[trimmed(model).toLowerCase()];
}

// The model sent upstream, from a hook context or a task.
function upstreamModel(ctx) {
  return (ctx && (ctx.upstreamModel || ctx.model)) || "";
}

// The submit reservation covers the output video and paid images; input video is settled from Tencent's usage.
function vegaTokens(model, body) {
  const profile = vegaModel(model);
  const images = (body.content || []).filter((item) => item && item.type === "image_url").length;
  const seconds = body.duration === undefined ? 5 : body.duration === -1 ? profile.maxDuration : body.duration;
  const imageTokens = profile.imageTokens ? Math.max(0, images - profile.freeImages) * profile.imageTokens : 0;
  return seconds * profile.tokens[body.resolution || profile.defaultResolution] + imageTokens;
}

// A final references its draft by the gateway task id, as Doubao's does; the host resolves it to Tencent's.
function draftId(item) {
  return item.type === "draft_task" && item.draft_task ? trimmed(item.draft_task.id) : "";
}

function draftTaskIds(content) {
  return (content || []).map(draftId).filter(Boolean);
}

function upstreamDraftContent(content, originTasks) {
  return (content || []).map((item) => {
    const id = draftId(item);
    if (!id) return item;
    const origin = (originTasks || []).find((task) => task && task.taskId === id);
    if (!origin || !trimmed(origin.upstreamTaskId)) throw new Error("origin task is unavailable");
    return Object.assign({}, item, { draft_task: Object.assign({}, item.draft_task, { id: trimmed(origin.upstreamTaskId) }) });
  });
}

function vegaRequest(model, req, metadata) {
  const profile = vegaModel(model);
  const content = [];
  const prompt = trimmed(req.prompt);
  if (prompt) content.push({ type: "text", text: prompt });
  const images = (Array.isArray(req.images) ? req.images : [req.image || req.input_reference || req.image_url]).map(trimmed).filter(Boolean);
  if (images.length > 2) throw new Error("images takes a first and a last frame; put reference images in metadata.content");
  images.forEach((url, index) => content.push({ type: "image_url", image_url: { url: url }, role: index ? "last_frame" : "first_frame" }));
  if (metadata.content !== undefined) {
    if (!Array.isArray(metadata.content)) throw new Error("metadata.content must be an array");
    for (const item of metadata.content) {
      if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error("metadata.content items must be objects");
      content.push(item);
    }
  }
  if (!content.length) throw new Error("prompt or media is required");

  const body = { content: content };
  const resolution = metadata.resolution ?? req.resolution;
  if (resolution !== undefined) {
    if (!profile.tokens[resolution]) throw new Error("resolution must be one of " + Object.keys(profile.tokens).join(", "));
    body.resolution = resolution;
  }
  const ratio = metadata.ratio ?? req.ratio;
  if (ratio !== undefined) {
    if (!VEGA_RATIOS.includes(ratio)) throw new Error("ratio must be one of " + VEGA_RATIOS.join(", "));
    body.ratio = ratio;
  }
  const rawDuration = metadata.duration ?? req.duration ?? req.seconds;
  if (rawDuration !== undefined && rawDuration !== "") {
    const duration = Number(rawDuration);
    const auto = profile.autoDuration && duration === -1;
    if (!auto && (!Number.isInteger(duration) || duration < VEGA_MIN_DURATION || duration > profile.maxDuration))
      throw new Error("duration must be " + (profile.autoDuration ? "-1 or " : "") + "an integer between " + VEGA_MIN_DURATION + " and " + profile.maxDuration);
    body.duration = duration;
  }
  if (metadata.options !== undefined) {
    if (!metadata.options || typeof metadata.options !== "object" || Array.isArray(metadata.options)) throw new Error("metadata.options must be an object");
    body.options = metadata.options;
  }
  return body;
}

function resultFiles(data) {
  const items = data && Array.isArray(data.data) ? data.data : [];
  const files = [];
  const content = (data && data.content) || {};
  if (content.video_url) files.push({ key: "video", type: "video", url: content.video_url });
  if (content.last_frame_url) files.push({ key: "last_frame", type: "image", url: content.last_frame_url });
  for (const item of items) if (item && item.url) files.push({ key: trimmed(item.type).toLowerCase() || "model", type: "file", url: item.url });
  const preview = items.find((item) => item && item.preview_image_url);
  if (preview) files.push({ key: "preview", type: "image", url: preview.preview_image_url });
  return files;
}

export function buildSubmitRequest(ctx) {
  const model = upstreamModel(ctx);
  const vega = Boolean(vegaModel(model));
  const body = Object.assign({}, ctx.requestBody, { model: model });
  if (vega) body.content = upstreamDraftContent(body.content, ctx.originTasks);
  return {
    url: apiRoot(ctx) + (vega ? "/v1/wand/vega-videos/tasks" : "/v1/api/3d/submit"),
    method: "POST",
    headers: { Authorization: "Bearer " + ctx.apiKey, "Content-Type": "application/json" },
    body: body,
  };
}

export function parseSubmitResponse(ctx, resp) {
  const body = resp.body || {};
  const taskId = trimmed(body.id);
  if (!taskId) throw new Error(trimmed(body.error && body.error.message) || trimmed(body.message) || "task id is empty");
  return { taskId: taskId, taskData: body };
}

export function extractUsage(ctx) {
  const model = upstreamModel(ctx);
  const kind = family(model);
  if (kind === "vega") {
    const tokens = vegaTokens(model, ctx.requestBody || {});
    // A per-call price stands for a five-second video at the default resolution.
    return { tokens: ctx.usagePurpose === "billing_ratios" ? tokens / vegaTokens(model, {}) : tokens };
  }
  const credits = requestCredits(kind, ctx.requestBody || {});
  // A per-call price is multiplied by every numeric fact, and stands for a request with one image and no options.
  if (ctx.usagePurpose === "billing_ratios") return { credits: credits / requestCredits(kind, {}) };
  return { credits: credits };
}

export function extractUsageOnComplete(task, taskResult, body) {
  const kind = family(upstreamModel(task));
  if (kind === "v36flash") {
    // A missing or zero count keeps the reservation.
    const credits = Number(body && body.result_credit_consumed);
    return Number.isFinite(credits) && credits > 0 ? { credits: credits } : {};
  }
  const usage = body && body.tokenhub_usage;
  return kind === "vega" && usage && usage.total_tokens != null ? { tokens: usage.total_tokens } : {};
}

export function buildQueryRequest(ctx) {
  if (vegaModel(upstreamModel(ctx))) {
    return {
      url: apiRoot(ctx) + "/v1/wand/vega-videos/tasks/" + encodeURIComponent(ctx.taskId),
      method: "GET",
      headers: { Authorization: "Bearer " + ctx.apiKey },
    };
  }
  return {
    url: apiRoot(ctx) + "/v1/api/3d/query",
    method: "POST",
    headers: { Authorization: "Bearer " + ctx.apiKey, "Content-Type": "application/json" },
    body: { model: ctx.upstreamModel, id: ctx.taskId },
  };
}

export function parseTaskResult(ctx, body) {
  const statuses = {
    queued: "QUEUED",
    pending: "QUEUED",
    in_progress: "IN_PROGRESS",
    processing: "IN_PROGRESS",
    running: "IN_PROGRESS",
    completed: "SUCCESS",
    succeeded: "SUCCESS",
    failed: "FAILURE",
    cancelled: "FAILURE",
  };
  const data = body || {};
  const mapped = statuses[data.status];
  const result = { status: mapped || "UNKNOWN" };
  if (!mapped) result.reason = "unrecognized status: " + String(data.status || "");
  if (mapped === "FAILURE") result.reason = trimmed(data.error && data.error.message) || trimmed(data.message) || "task failed";
  if (mapped === "SUCCESS") {
    const outputs = resultFiles(data).filter((file) => file.type !== "image");
    const file = outputs.find((item) => item.key === "glb") || outputs[0];
    if (file) result.url = file.url;
  }
  return result;
}

export function listArtifacts(task) {
  if (task.status !== "SUCCESS") return [];
  return resultFiles(task.data).map((file) =>
    ARTIFACT_MIME_TYPES[file.key] ? { key: file.key, type: file.type, mimeType: ARTIFACT_MIME_TYPES[file.key] } : { key: file.key, type: file.type }
  );
}

export function buildContentRequest(ctx) {
  const file = resultFiles(ctx.data).find((item) => item.key === ctx.artifactKey);
  if (!file) throw new Error("artifact_not_found");
  return { url: file.url, method: ctx.clientRequest.method, credentialless: true };
}

function videoRequest(body) {
  if (body && body.kind === "json") {
    if (!body.value || typeof body.value !== "object" || Array.isArray(body.value)) throw new Error("JSON object required");
    return body.value;
  }
  if (!body || body.kind !== "multipart") throw new Error("JSON or multipart body required");
  const req = {};
  for (const name of Object.keys(body.fields || {})) req[name] = body.fields[name][0];
  return req;
}

export const protocols = {
  openai_video: {
    decodeRequest: function (ctx) {
      const req = videoRequest(ctx.body);
      let metadata = req.metadata === undefined || req.metadata === "" ? {} : req.metadata;
      if (typeof metadata === "string") {
        try {
          metadata = JSON.parse(metadata);
        } catch (e) {
          metadata = null;
        }
      }
      if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) throw new Error("metadata must be a JSON object");

      const model = upstreamModel(ctx);
      const kind = family(model);
      if (kind === "vega") {
        if ((ctx.body.files || []).length) throw new Error("WAND-Vega takes media as URLs or data: URLs");
        const intent = { kind: "submit", model: ctx.model, action: "generate", requestBody: vegaRequest(model, req, metadata) };
        const originTaskIds = draftTaskIds(intent.requestBody.content);
        if (originTaskIds.length) intent.originTaskIds = originTaskIds;
        return intent;
      }
      const requestBody = vendorParams(metadata, kind);
      const multiView = requestBody.multi_view_images !== undefined;
      const image =
        trimmed(req.image) || trimmed(Array.isArray(req.images) ? req.images[0] : req.images) || trimmed(req.input_reference) || trimmed(req.image_url);
      const file = (ctx.body.files || []).find((item) => ["image", "input_reference", "image_url"].includes(item.field));
      // 3.6 takes the front view as the single image next to the other views; 3.6 flash, 3.0 and 3.1 take either.
      const withImage = Boolean(image || file) && (!multiView || kind === "v36");
      if (withImage) {
        if (/^https?:\/\//i.test(image)) requestBody.image_url = image;
        // slice shares the string; replace would copy an image of several megabytes
        else if (image) requestBody.image_base64 = /^data:[^,]*;base64,/i.test(image.slice(0, 128)) ? image.slice(image.indexOf(",") + 1) : image;
        else requestBody.image_base64 = { __fileRef: file.ref, encoding: "base64" };
      }
      // Tencent rejects a prompt sent with an image, except in Sketch mode.
      const prompt = trimmed(req.prompt);
      if (prompt && (withImage ? requestBody.generate_type === "Sketch" : !multiView)) requestBody.prompt = prompt;
      if (!withImage && !multiView && !prompt) throw new Error("prompt or image is required");
      return { kind: "submit", model: ctx.model, action: "generate", requestBody: requestBody };
    },
    render: function (ctx, task) {
      const data = task.data && typeof task.data === "object" && !Array.isArray(task.data) ? task.data : {};
      const properties = task.properties || {};
      if (!vegaModel(properties.upstream_model_name || properties.origin_model_name)) return data;
      const output = {
        id: task.task_id,
        object: "video",
        model: task.properties ? task.properties.origin_model_name || "" : "",
        status: VIDEO_STATUSES[task.status] || "unknown",
        progress: Number(String(task.progress || "0").replace("%", "")),
        created_at: task.created_at,
        completed_at: task.updated_at,
      };
      if (data.duration !== undefined) output.seconds = String(data.duration);
      if (data.error) output.error = { code: data.error.code || "", message: data.error.message || "" };
      return output;
    },
  },
};
