const FOLDER_ID = '1cVtqGBGwI5U62GNvd7_3USbCZdYmn_hk';
const FILE_NAME = '新书工作台存档_百世修长生对标_v3.3.2.json';
const SECRET_KEY = '112233';

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    if (!e || !e.parameter || e.parameter.key !== SECRET_KEY) {
      return jsonOut({ ok: false, error: 'unauthorized' });
    }
    const folder = DriveApp.getFolderById(FOLDER_ID);
    const files = folder.getFilesByName(FILE_NAME);
    if (!files.hasNext()) {
      return jsonOut({ ok: false, error: 'file_not_found' });
    }
    const file = files.next();
    return jsonOut({
      ok: true,
      updatedAt: file.getLastUpdated().toISOString(),
      content: file.getBlob().getDataAsString('UTF-8')
    });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents || '{}');
    if (payload.key !== SECRET_KEY) {
      return jsonOut({ ok: false, error: 'unauthorized' });
    }
    const content = String(payload.content || '');
    if (!content) return jsonOut({ ok: false, error: 'empty_content' });
    const folder = DriveApp.getFolderById(FOLDER_ID);
    const files = folder.getFilesByName(FILE_NAME);
    let file;
    if (files.hasNext()) {
      file = files.next();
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
