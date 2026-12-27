// === 《百世求道》写作工作台 v4.0 Google Apps Script 同步脚本 ===
// 请填入你自己的 Google Drive 文件夹 ID 与高强度随机密钥（切勿使用弱默认密码）：
const FOLDER_ID = 'YOUR_GOOGLE_DRIVE_FOLDER_ID';
const FILE_NAME = '新书工作台存档_百世修长生对标_v3.3.2.json';
const SECRET_KEY = 'REPLACE_WITH_STRONG_SECRET';

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getLatestFile(folder) {
  const files = folder.getFilesByName(FILE_NAME);
  let latest = null;
  while (files.hasNext()) {
    const f = files.next();
    if (!latest || f.getLastUpdated().getTime() > latest.getLastUpdated().getTime()) {
      latest = f;
    }
  }
  return latest;
}

function buildStats(rawText) {
  try {
    const obj = JSON.parse(rawText);
    return {
      ch: Array.isArray(obj.chapters) ? obj.chapters.length : 0,
      el: Array.isArray(obj.editLog) ? obj.editLog.length : 0,
      prov: Array.isArray(obj.currentDraft && obj.currentDraft.provenance) ? obj.currentDraft.provenance.length : 0,
      draftNum: (obj.currentDraft && obj.currentDraft.num) ? String(obj.currentDraft.num) : ''
    };
  } catch (e) {
    return { ch: 0, el: 0, prov: 0, draftNum: '' };
  }
}

function doGet(e) {
  try {
    if (!e || !e.parameter || e.parameter.key !== SECRET_KEY) {
      return jsonOut({ ok: false, error: 'unauthorized' });
    }
    const folder = DriveApp.getFolderById(FOLDER_ID);
    const file = getLatestFile(folder);
    if (!file) {
      return jsonOut({ ok: false, error: 'file_not_found' });
    }
    const raw = file.getBlob().getDataAsString('UTF-8');
    if (e.parameter.meta === '1') {
      return jsonOut({
        ok: true,
        metaOnly: true,
        updatedAt: file.getLastUpdated().toISOString(),
        stats: buildStats(raw)
      });
    }
    return jsonOut({
      ok: true,
      updatedAt: file.getLastUpdated().toISOString(),
      content: raw
    });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (payload.key !== SECRET_KEY) {
      return jsonOut({ ok: false, error: 'unauthorized' });
    }
    const folder = DriveApp.getFolderById(FOLDER_ID);
    const existing = getLatestFile(folder);
    if (payload.action === 'meta') {
      if (!existing) return jsonOut({ ok: false, error: 'file_not_found' });
      const raw = existing.getBlob().getDataAsString('UTF-8');
      return jsonOut({
        ok: true,
        metaOnly: true,
        updatedAt: existing.getLastUpdated().toISOString(),
        stats: buildStats(raw)
      });
    }
    if (payload.action === 'pull') {
      if (!existing) return jsonOut({ ok: false, error: 'file_not_found' });
      return jsonOut({
        ok: true,
        updatedAt: existing.getLastUpdated().toISOString(),
        content: existing.getBlob().getDataAsString('UTF-8')
      });
    }
    const content = String(payload.content || '');
    if (!content) return jsonOut({ ok: false, error: 'empty_content' });
    let file;
    if (existing) {
      file = existing;
      file.setContent(content);
    } else {
      file = folder.createFile(FILE_NAME, content, 'application/json');
    }
    return jsonOut({
      ok: true,
      fileId: file.getId(),
      updatedAt: file.getLastUpdated().toISOString()
    });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}
