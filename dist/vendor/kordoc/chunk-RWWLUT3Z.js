import {
  ensureModelsIn,
  getModelStatusIn,
  getModelsDir
} from "./chunk-BDBVGJW3.js";

// src/ocr/models.ts
import { join } from "./node-shims.js";
import { stat } from "./node-shims.js";
var OCR_DET_MODEL = {
  name: "PP-OCRv5 mobile det",
  filename: "det.onnx",
  url: "https://huggingface.co/PaddlePaddle/PP-OCRv5_mobile_det_onnx/resolve/main/inference.onnx",
  sha256: "a431985659dc921974177a95adcfbb90fd9e51989a5e04d70d0b75f597b6e61d",
  sizeMb: 5
};
var OCR_SERVER_DET_MODEL = {
  name: "PP-OCRv5 server det",
  filename: "det_server.onnx",
  url: "https://huggingface.co/PaddlePaddle/PP-OCRv5_server_det_onnx/resolve/main/inference.onnx",
  sha256: "10803475a591f7dc623e24670fb5752ec94d39a1f8cf069aac1b6f0ce19cfc85",
  sizeMb: 88,
  // models --export/--import 묶음에 들지 않으니 그 안내 대신
  offlineHint: "\uC628\uB77C\uC778 PC\uC5D0\uC11C \uBC1B\uC740 \uD30C\uC77C\uC744 \uC774 PC \uBAA8\uB378 \uCE90\uC2DC\uC758 ppocr/det_server.onnx \uB85C \uBC18\uC785\uD558\uAC70\uB098(SHA-256 \uC744 \uAC80\uC99D\uD55C\uB2E4), ocrDet \uC5D0 \uB85C\uCEEC \uD30C\uC77C {path, sha256} \uC744 \uC9C0\uC815\uD558\uC138\uC694"
};
var OCR_V6_MEDIUM_DET_MODEL = {
  name: "PP-OCRv6 medium det",
  filename: "det_v6_medium.onnx",
  url: "https://huggingface.co/PaddlePaddle/PP-OCRv6_medium_det_onnx/resolve/main/inference.onnx",
  sha256: "eb13b44b25bb36f89528b68720af8a61d9cf381176107f465db1757b65d086e1",
  sizeMb: 62,
  offlineHint: "\uC628\uB77C\uC778 PC\uC5D0\uC11C \uBC1B\uC740 \uD30C\uC77C\uC744 \uC774 PC \uBAA8\uB378 \uCE90\uC2DC\uC758 ppocr/det_v6_medium.onnx \uB85C \uBC18\uC785\uD558\uAC70\uB098(SHA-256 \uC744 \uAC80\uC99D\uD55C\uB2E4), ocrDet \uC5D0 \uB85C\uCEEC \uD30C\uC77C {path, sha256} \uC744 \uC9C0\uC815\uD558\uC138\uC694"
};
var OCR_REC_MODEL = {
  name: "PP-OCRv5 korean rec",
  filename: "rec_korean.onnx",
  url: "https://huggingface.co/PaddlePaddle/korean_PP-OCRv5_mobile_rec_onnx/resolve/main/inference.onnx",
  sha256: "92f0b7785e64fc9090106a241cf4c1eb97472824558272751b88a2a4476d3a08",
  sizeMb: 13
};
var OCR_HANDWRITING_REC_MODEL = {
  name: "Korean handwriting rec",
  filename: "rec_korean_hw.onnx",
  url: "https://huggingface.co/Rebeccaaaaaaaa/korean-handwriting-rec/resolve/bb4c2714cf6b05e5d13bfe22199d0e6d30866597/model/rec_korean_hw.onnx",
  sha256: "1655d6abd17989f1922855dd77922e532e74275fe237e5f07174b623993fef81",
  sizeMb: 15,
  offlineHint: "\uC628\uB77C\uC778 PC\uC5D0\uC11C \uBC1B\uC740 \uD30C\uC77C\uC744 \uC774 PC \uBAA8\uB378 \uCE90\uC2DC\uC758 ppocr/rec_korean_hw.onnx \uB85C \uBC18\uC785\uD558\uAC70\uB098(SHA-256 \uC744 \uAC80\uC99D\uD55C\uB2E4), ocrRec \uC5D0 \uB85C\uCEEC \uD30C\uC77C {path, sha256} \uC744 \uC9C0\uC815\uD558\uC138\uC694"
};
var OCR_REC_DICT = {
  name: "PP-OCRv5 korean dict",
  filename: "rec_korean.yml",
  url: "https://huggingface.co/PaddlePaddle/korean_PP-OCRv5_mobile_rec_onnx/resolve/main/inference.yml",
  sha256: "f757fa1c40e99edcf27e9cce879b93eb2a51fa46f5ef39095689b8c37dd75998",
  sizeMb: 1
};
var ALL_OCR_MODELS = [OCR_DET_MODEL, OCR_REC_MODEL, OCR_REC_DICT];
function getOcrModelsDir() {
  return getModelsDir("ppocr");
}
async function ensureOcrModels(onProgress) {
  return ensureModelsIn(getOcrModelsDir(), ALL_OCR_MODELS, onProgress);
}
async function getOcrModelStatus() {
  return getModelStatusIn(getOcrModelsDir(), ALL_OCR_MODELS);
}
var DEFAULT_OCR_MODELS = Object.freeze({
  det: { spec: OCR_DET_MODEL },
  rec: { spec: OCR_REC_MODEL },
  dict: { spec: OCR_REC_DICT }
});
function resolveOcrModels(o) {
  const file = (f) => ({ file: { path: f.path, sha256: f.sha256.toLowerCase() } });
  const det = o?.ocrDet;
  return {
    det: det === void 0 || det === "mobile" ? DEFAULT_OCR_MODELS.det : det === "server" ? { spec: OCR_SERVER_DET_MODEL } : det === "medium" ? { spec: OCR_V6_MEDIUM_DET_MODEL } : file(det),
    rec: o?.ocrRec === "handwriting" ? { spec: OCR_HANDWRITING_REC_MODEL } : o?.ocrRec && o.ocrRec !== "auto" && o.ocrRec !== "printed" ? file(o.ocrRec) : DEFAULT_OCR_MODELS.rec,
    dict: o?.ocrRecDict ? file(o.ocrRecDict) : DEFAULT_OCR_MODELS.dict
  };
}
function handwritingFallbackModels(sel) {
  return { ...sel, rec: { spec: OCR_HANDWRITING_REC_MODEL } };
}
function ocrSelectionKey(sel) {
  const k = (s) => "spec" in s ? `spec:${s.spec.filename}` : `file:${s.file.sha256}:${s.file.path}`;
  return [k(sel.det), k(sel.rec), k(sel.dict)].join("|");
}
function ocrSourcePath(s) {
  return "spec" in s ? ocrModelPath(s.spec) : s.file.path;
}
var verifiedInProcess = /* @__PURE__ */ new Map();
var fileStamp = async (path) => {
  try {
    const st = await stat(path);
    return `${st.size}:${st.mtimeMs}`;
  } catch {
    return null;
  }
};
async function ensureOcrModelsFor(sel, onProgress) {
  const dir = getOcrModelsDir();
  const todo = [];
  for (const s of [sel.det, sel.rec, sel.dict]) {
    if (!("spec" in s)) continue;
    const path = join(dir, s.spec.filename);
    const stamp = await fileStamp(path);
    if (!stamp || verifiedInProcess.get(path) !== stamp) todo.push(s.spec);
  }
  if (!todo.length) return;
  await ensureModelsIn(dir, todo, onProgress);
  for (const spec of todo) {
    const path = join(dir, spec.filename), stamp = await fileStamp(path);
    if (stamp) verifiedInProcess.set(path, stamp);
  }
}
async function ocrModelsCached(sel = DEFAULT_OCR_MODELS) {
  for (const s of [sel.det, sel.rec, sel.dict]) {
    try {
      if (!(await stat(ocrSourcePath(s))).size) return false;
    } catch {
      return false;
    }
  }
  return true;
}
function parseCharacterDict(yml) {
  const lines = yml.split(/\r?\n/);
  const chars = [];
  let inDict = false;
  let dictIndent = -1;
  for (const line of lines) {
    if (!inDict) {
      const m2 = /^(\s*)character_dict:\s*$/.exec(line);
      if (m2) {
        inDict = true;
        dictIndent = m2[1].length;
      }
      continue;
    }
    const m = /^(\s*)- (.*)$/.exec(line);
    if (m && m[1].length >= dictIndent) {
      let v = m[2];
      if (v.length >= 2 && (v.startsWith("'") && v.endsWith("'") || v.startsWith('"') && v.endsWith('"'))) {
        v = v.slice(1, -1).replace(/''/g, "'");
      }
      chars.push(v);
      continue;
    }
    if (line.trim() !== "") break;
  }
  return chars;
}
function ocrModelPath(spec) {
  return join(getOcrModelsDir(), spec.filename);
}

export {
  OCR_DET_MODEL,
  OCR_SERVER_DET_MODEL,
  OCR_V6_MEDIUM_DET_MODEL,
  OCR_REC_MODEL,
  OCR_HANDWRITING_REC_MODEL,
  OCR_REC_DICT,
  ALL_OCR_MODELS,
  getOcrModelsDir,
  ensureOcrModels,
  getOcrModelStatus,
  DEFAULT_OCR_MODELS,
  resolveOcrModels,
  handwritingFallbackModels,
  ocrSelectionKey,
  ocrSourcePath,
  ensureOcrModelsFor,
  ocrModelsCached,
  parseCharacterDict,
  ocrModelPath
};
