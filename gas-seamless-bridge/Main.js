/**
 * @file Main.js
 * @description สะพานเชื่อมไร้รอยต่อ (Seamless Bridge) สำหรับลิงก์ Google Apps Script เดิม
 * ให้แสดงผลระบบใหม่บน https://umd-ksr.vercel.app เต็มหน้าจอมือถือและคอมพิวเตอร์โดยไม่ต้องเปลี่ยนลิงก์
 */

function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('ระบบบริหารข้อมูลการดำเนินงานศูนย์ไกล่เกลี่ยข้อพิพาทภาคประชาชน')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
}
