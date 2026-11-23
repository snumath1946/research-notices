// src/hwpx/com-fallback.ts
import { execFile } from "./node-shims.js";
import { platform } from "./node-shims.js";
import { win32 } from "./node-shims.js";
import { promisify } from "./node-shims.js";
var execFileAsync = promisify(execFile);
function powershellPath() {
  return win32.join(process.env.SystemRoot || process.env.windir || "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
}
var NO_HANCOM_ENV = "KORDOC_NO_HANCOM";
function hancomAllowed(options) {
  return platform() === "win32" && options?.hancomFallback !== false && process.env[NO_HANCOM_ENV] !== "1";
}
function isComFallbackAvailable(options) {
  return hancomAllowed(options);
}
function isEncryptedHwpx(manifestXml) {
  return manifestXml.includes("encryption-data");
}
async function extractTextViaCom(filePath) {
  if (platform() !== "win32") {
    throw new Error("COM fallback\uC740 Windows\uC5D0\uC11C\uB9CC \uC0AC\uC6A9 \uAC00\uB2A5\uD569\uB2C8\uB2E4");
  }
  const { args, env } = comPowerShellInvocation(filePath);
  const { stdout } = await execFileAsync(powershellPath(), args, {
    encoding: "utf-8",
    env,
    timeout: 12e4,
    // 2분 타임아웃
    windowsHide: true,
    maxBuffer: 50 * 1024 * 1024
    // 50MB
  });
  const trimmed = stdout.trim();
  const jsonStart = trimmed.indexOf("{");
  if (jsonStart < 0) throw new Error(`COM \uCD9C\uB825\uC5D0 JSON\uC774 \uC5C6\uC2B5\uB2C8\uB2E4: ${trimmed.slice(0, 200)}`);
  const json = JSON.parse(trimmed.slice(jsonStart));
  if (json.error) {
    throw new Error(`COM \uD14D\uC2A4\uD2B8 \uCD94\uCD9C \uC2E4\uD328: ${json.error}`);
  }
  const warnings = [];
  const pages = Array.isArray(json.pages) ? json.pages : [];
  const pageCount = json.pageCount ?? pages.length;
  if (pages.length === 0) {
    warnings.push({ message: "COM\uC73C\uB85C \uD14D\uC2A4\uD2B8\uB97C \uCD94\uCD9C\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4", code: "COM_EMPTY" });
  }
  return { pages, pageCount, warnings };
}
function comPowerShellInvocation(filePath) {
  const ps1 = `
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = 'Stop'

$src = $env:KORDOC_COM_SRC
$tmpDir = Join-Path $env:TEMP ('hwp-com-' + [guid]::NewGuid().ToString('N'))

try {
  # \uD3F4\uB354 \uB9CC\uB4E4\uAE30\xB7\uBCF5\uC0AC\uB3C4 try \uC548 \u2014 \uBCF5\uC0AC\uAC00 \uC2E4\uD328\uD574\uB3C4 finally \uAC00 \uC784\uC2DC \uD3F4\uB354\uB97C \uC9C0\uC6B4\uB2E4 (#177)
  [void](New-Item -ItemType Directory -Path $tmpDir -Force)
  $tmpFile = Join-Path $tmpDir (Split-Path $src -Leaf)
  Copy-Item -LiteralPath $src -Destination $tmpFile -Force
  $hwp = New-Object -ComObject HWPFrame.HwpObject
  $hwp.RegisterModule('FilePathCheckDLL', 'FilePathCheckerModuleExample') | Out-Null
  # suspendpassword: \uC5F4\uAE30 \uC554\uD638\uAC00 \uAC78\uB9B0 \uBB38\uC11C\uB294 \uC554\uD638 \uC785\uB825 \uCC3D\uC744 \uB744\uC6B0\uC9C0 \uC54A\uACE0 \uBC14\uB85C \uC2E4\uD328 \u2014 \uC228\uC740 \uCC3D\uC774 \uC785\uB825\uC744 \uAE30\uB2E4\uB9AC\uBA70 \uBA48\uCD94\uB358 \uAC83 (#93)
  $opened = $hwp.Open($tmpFile, '', 'suspendpassword:TRUE;forceopen:TRUE;versionwarning:FALSE')
  if (-not $opened) { throw 'Open \uC2E4\uD328 (\uC5F4\uAE30 \uC554\uD638\uAC00 \uAC78\uB9B0 \uBB38\uC11C\uC77C \uC218 \uC788\uC74C)' }
  $pc = $hwp.PageCount
  $result = @{ pageCount = $pc; pages = @() }
  for ($p = 1; $p -le $pc; $p++) {
    $t = $hwp.GetPageText($p, 0)
    $result.pages += @($t)
  }
  $hwp.Clear(1) | Out-Null
  try { $hwp.Quit() | Out-Null } catch { }
  [System.Runtime.InteropServices.Marshal]::ReleaseComObject($hwp) | Out-Null
  [GC]::Collect()
  [GC]::WaitForPendingFinalizers()
  $result | ConvertTo-Json -Depth 3 -Compress
} catch {
  @{ error = $_.Exception.Message } | ConvertTo-Json -Compress
} finally {
  # \uC784\uC2DC \uD30C\uC77C \uC815\uB9AC + \uC880\uBE44 Hwp.exe \uBC29\uC9C0\uC6A9 garbage collect
  try { Remove-Item -LiteralPath $tmpDir -Recurse -Force -ErrorAction SilentlyContinue } catch { }
  [GC]::Collect()
  [GC]::WaitForPendingFinalizers()
}
`;
  return {
    args: ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", ps1],
    env: { ...process.env, KORDOC_COM_SRC: filePath }
  };
}
function comResultToParseResult(pages, pageCount, warnings) {
  const blocks = [];
  const lines = [];
  for (let i = 0; i < pages.length; i++) {
    const text = (pages[i] ?? "").trim();
    if (!text) continue;
    const paragraphs = text.split(/\n/);
    for (const para of paragraphs) {
      const trimmed = para.trim();
      if (!trimmed) continue;
      blocks.push({ type: "paragraph", text: trimmed, pageNumber: i + 1 });
      lines.push(trimmed);
    }
  }
  const markdown = lines.join("\n\n");
  const metadata = { pageCount, pageMode: "layout" };
  warnings.push({
    message: "DRM \uBB38\uC11C: \uD55C\uCEF4 COM API\uB85C \uD14D\uC2A4\uD2B8 \uCD94\uCD9C (\uC11C\uC2DD/\uD45C \uC815\uBCF4 \uC81C\uD55C\uC801)",
    code: "DRM_COM_FALLBACK"
  });
  return {
    markdown,
    blocks,
    metadata,
    warnings: warnings.length > 0 ? warnings : void 0
  };
}

export {
  powershellPath,
  NO_HANCOM_ENV,
  hancomAllowed,
  isComFallbackAvailable,
  isEncryptedHwpx,
  extractTextViaCom,
  comResultToParseResult
};
