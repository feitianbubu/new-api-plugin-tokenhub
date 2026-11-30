export const meta = {
  apiVersion: 1,
  key: "feitianbubu_tokenhub",
  name: "Tencent TokenHub",
  icon: "Hunyuan.Color",
  description: {
    en: "Tencent TokenHub Hunyuan 3D generation from text, images, multiple views or sketches",
    zh: "腾讯 TokenHub 混元生3D（文生、图生、多视图与草图）",
  },
  version: "1.0.0",
  author: { name: "feitianbubu", url: "https://github.com/feitianbubu" },
  website: "https://cloud.tencent.com/document/product/1823/137181",
  baseUrl: "https://tokenhub.tencentmaas.com",
  allowedHosts: ["tokenhub.tencentmaas.com"],
  keyHint: { en: "TokenHub API Key", zh: "TokenHub API Key" },
  channelTypes: [23], // Tencent-type channels reach TokenHub with the same API key
  models: ["hy-3d-3.0", "hy-3d-3.1", "hy-3d-3.6", "hy-3d-express"],
  fetchMode: "per_task",
  usageSchema: {
    // Credits Tencent deducts for the request, from its published per-call table.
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
        { label: "Single image · textured", facts: { credits: 55 } },
        { label: "Single image · geometry", facts: { credits: 25 } },
        { label: "Multi-view · textured", facts: { credits: 75 } },
        { label: "Multi-view · geometry", facts: { credits: 45 } },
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
  ],
  protocols: ["openai_video"],
};

const TOKENHUB_URL = "https://tokenhub.tencentmaas.com";
const SUBMIT_PATH = "/v1/api/3d/submit";
const QUERY_PATH = "/v1/api/3d/query";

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
// SDK clients send metadata values as strings.
const JSON_PARAMS = ["multi_view_images", "enable_pbr", "face_count", "enable_geometry", "face_strict_mode", "seam_less", "bake_lighting", "ao_strength"];

// Credits of a request with one image and no options: the tier a per-call price stands for.
const BASE_CREDITS = { pro: 20, express: 15, v36: 55 };
const PRO_TYPE_CREDITS = { Normal: 20, LowPoly: 25, Geometry: 15, Sketch: 25 };

function trimmed(value) {
  return String(value || "").trim();
}

// A Tencent-type channel without an address has the old Hunyuan one, which takes SecretId keys only.
function apiRoot(ctx) {
  const baseUrl = trimmed(ctx.baseUrl);
  return !baseUrl || /^https?:\/\/hunyuan\.tencentcloudapi\.com\/?$/i.test(baseUrl) ? TOKENHUB_URL : baseUrl;
}

function family(model) {
  const name = trimmed(model).toLowerCase();
  if (name.includes("express")) return "express";
  return name.includes("3.6") ? "v36" : "pro";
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
  if (kind === "v36") return (body.generate_type === "Geometry" ? 25 : 55) + (body.multi_view_images ? 20 : 0);
  const generateType = body.generate_type;
  let credits = PRO_TYPE_CREDITS[generateType] || 20;
  if (body.multi_view_images) credits += 10;
  // Tencent ignores enable_pbr for Geometry and face_count for LowPoly.
  if (enabled(body.enable_pbr) && generateType !== "Geometry") credits += 10;
  if (body.face_count !== undefined && generateType !== "LowPoly") credits += 10;
  if (body.result_format) credits += 5;
  return credits;
}

function resultFiles(data) {
  const items = data && typeof data === "object" && Array.isArray(data.data) ? data.data : [];
  const files = [];
  for (const item of items) {
    const url = trimmed(item && item.url);
    if (!url) continue;
    let key = trimmed(item.type).toLowerCase() || "model";
    if (
      files.some(function (file) {
        return file.key === key;
      })
    )
      key = key + "-" + files.length;
    files.push({ key: key, url: url, preview: trimmed(item.preview_image_url) });
  }
  return files;
}

function previewUrl(files) {
  for (const file of files) if (file.preview) return file.preview;
  return "";
}

export function buildSubmitRequest(ctx) {
  return {
    url: apiRoot(ctx) + SUBMIT_PATH,
    method: "POST",
    headers: { Authorization: "Bearer " + ctx.apiKey, "Content-Type": "application/json" },
    body: Object.assign({}, ctx.requestBody || {}, { model: ctx.upstreamModel || ctx.model }),
  };
}

export function parseSubmitResponse(ctx, resp) {
  const body = resp.body || {};
  const taskId = trimmed(body.id);
  if (!taskId) throw new Error(trimmed(body.error && body.error.message) || trimmed(body.message) || "task id is empty");
  return { taskId: taskId, taskData: body };
}

export function extractUsage(ctx) {
  const kind = family(ctx.upstreamModel || ctx.model);
  const credits = requestCredits(kind, ctx.requestBody || {});
  // A per-call price is multiplied by every numeric fact, and stands for the base tier.
  if (ctx.usagePurpose === "billing_ratios") return { credits: credits / BASE_CREDITS[kind] };
  return { credits: credits };
}

export function buildQueryRequest(ctx) {
  return {
    url: apiRoot(ctx) + QUERY_PATH,
    method: "POST",
    headers: { Authorization: "Bearer " + ctx.apiKey, "Content-Type": "application/json" },
    body: { model: ctx.upstreamModel || ctx.model, id: ctx.taskId },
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
    failed: "FAILURE",
    cancelled: "FAILURE",
  };
  const data = body && typeof body === "object" ? body : {};
  const mapped = statuses[data.status];
  const result = { status: mapped || "UNKNOWN" };
  if (!mapped) result.reason = "unrecognized status: " + String(data.status || "");
  if (mapped === "FAILURE") result.reason = trimmed(data.error && data.error.message) || trimmed(data.message) || "task failed";
  if (mapped === "SUCCESS") {
    const files = resultFiles(data);
    const glb = files.find(function (file) {
      return file.key === "glb";
    });
    if (files.length) result.url = (glb || files[0]).url;
  }
  return result;
}

export function listArtifacts(task) {
  if (task.status !== "SUCCESS") return [];
  const files = resultFiles(task.data);
  const artifacts = files.map(function (file) {
    return file.key === "glb" ? { key: file.key, type: "file", mimeType: "model/gltf-binary" } : { key: file.key, type: "file" };
  });
  if (previewUrl(files)) artifacts.push({ key: "preview", type: "image" });
  return artifacts;
}

export function buildContentRequest(ctx) {
  const files = resultFiles(ctx.data);
  const file = files.find(function (item) {
    return item.key === ctx.artifactKey;
  });
  const url = ctx.artifactKey === "preview" ? previewUrl(files) : file && file.url;
  if (!url) throw new Error("artifact_not_found");
  return { url: url, method: ctx.clientRequest.method, credentialless: true };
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
      let metadata = req.metadata;
      if (typeof metadata === "string" && metadata.trim()) {
        try {
          metadata = JSON.parse(metadata);
        } catch (e) {
          metadata = null;
        }
      }
      if (metadata === undefined || metadata === "") metadata = {};
      if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) throw new Error("metadata must be a JSON object");

      const kind = family(ctx.upstreamModel || ctx.model);
      const requestBody = vendorParams(metadata, kind);
      const multiView = requestBody.multi_view_images !== undefined;
      const image = trimmed(req.image) || trimmed(Array.isArray(req.images) ? req.images[0] : req.images) || trimmed(req.input_reference);
      const file = (ctx.body.files || []).find(function (item) {
        return ["image", "input_reference"].includes(item.field);
      });
      // 3.6 takes the front view as the single image next to the other views; 3.0 and 3.1 take either.
      const withImage = Boolean(image || file) && (!multiView || kind === "v36");
      if (withImage) {
        if (/^https?:\/\//i.test(image)) requestBody.image_url = image;
        else if (image) requestBody.image_base64 = image.replace(/^data:[^,]*;base64,/i, "");
        else requestBody.image_base64 = { __fileRef: file.ref, encoding: "base64" };
      }
      // Tencent rejects a prompt sent with an image, except in Sketch mode.
      const prompt = trimmed(req.prompt);
      if (prompt && (withImage ? requestBody.generate_type === "Sketch" : !multiView)) requestBody.prompt = prompt;
      if (!withImage && !multiView && !prompt) throw new Error("prompt or image is required");
      return { kind: "submit", model: ctx.model, action: "generate", requestBody: requestBody };
    },
    render: function (ctx, task) {
      return task.data && typeof task.data === "object" && !Array.isArray(task.data) ? task.data : {};
    },
  },
};
