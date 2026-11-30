/**
 * @file Main.js
 * @description สะพานเชื่อมไร้รอยต่อ (Seamless Bridge) สำหรับลิงก์ Google Apps Script เดิม
 * 1) doGet: แสดงผลระบบใหม่บน https://umd-ksr.vercel.app เต็มหน้าจอ
 * 2) doPost: รับไฟล์จากระบบใหม่ไปจัดเก็บลง Google Drive โฟลเดอร์กลางอัตโนมัติ (ใช้พื้นที่ Supabase 0 KB)
 */

var DEFAULT_DRIVE_FOLDER_ID = '1wVwbI4I_5-90dycLVKANvqfjz4AZtK4I';

function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('ระบบบริหารข้อมูลการดำเนินงานศูนย์ไกล่เกลี่ยข้อพิพาทภาคประชาชน')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
}

function dummyDriveAuth() {
  DriveApp.getRootFolder();
}

function testNewDriveFolder() {
  var folder = DriveApp.getFolderById(DEFAULT_DRIVE_FOLDER_ID);
  Logger.log('DriveApp OK - Folder: ' + folder.getName());
}

function doPost(e) {
  try {
    var payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var expectedSecret = PropertiesService.getScriptProperties().getProperty('DRIVE_UPLOAD_SECRET');
    if (!expectedSecret || payload.secret !== expectedSecret) {
      return jsonResponse({ ok: false, error: 'Unauthorized upload secret' });
    }
    if (!payload.base64 || !payload.fileName) {
      return jsonResponse({ ok: false, error: 'Missing file payload' });
    }

    var rootFolderId = payload.folderId || DEFAULT_DRIVE_FOLDER_ID;
    var rootFolder = DriveApp.getFolderById(rootFolderId);
    var targetFolder = getOrCreateSubFolder(rootFolder, payload.subFolder || 'general');

    var bytes = Utilities.base64Decode(payload.base64);
    var blob = Utilities.newBlob(bytes, payload.mimeType || 'application/octet-stream', payload.fileName);
    var file = targetFolder.createFile(blob);

    try {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (shareErr) {
      // กรณีบัญชีองค์กรจำกัดการแชร์สาธารณะ ให้ใช้สิทธิ์ตามโฟลเดอร์แม่แทน
    }

    return jsonResponse({
      ok: true,
      fileId: file.getId(),
      url: 'https://drive.google.com/file/d/' + file.getId() + '/view',
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function getOrCreateSubFolder(parentFolder, folderName) {
  var cleanName = String(folderName).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60) || 'general';
  var iter = parentFolder.getFoldersByName(cleanName);
  if (iter.hasNext()) return iter.next();
  return parentFolder.createFolder(cleanName);
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
