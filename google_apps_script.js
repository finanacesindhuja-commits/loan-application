/**
 * GOOGLE APPS SCRIPT - LOAN SYSTEM SYNC
 * 
 * Instructions:
 * 1. Open Google Sheets (with your Gmail account).
 * 2. Click Extensions -> Apps Script.
 * 3. Delete any default code in Code.gs and paste this entire script.
 * 4. Click 'Save' (disk icon).
 * 5. Click 'Deploy' -> 'New deployment'.
 *    - Select type: 'Web app' (click the gear icon beside "Select type").
 *    - Description: "Loan Sync API"
 *    - Execute as: "Me"
 *    - Who has access: "Anyone" (Required so your backend/Render can send data to it).
 * 6. Click 'Deploy', authorize access if prompted.
 * 7. Copy the "Web app URL" (ends in /exec) and save it in your backend .env as:
 *    GOOGLE_SHEET_WEBAPP_URL=https://script.google.com/macros/s/.../exec
 */

// ==========================================
// PASSWORD PROTECTION & EDIT CONTROL
// ==========================================
const ADMIN_PASSWORD = "sindhujafinance"; // Ungalukku vendiya password-ai inga maathikkalam

function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu("🔐 Sheet Security")
    .addItem("🔓 Unlock Sheet to Edit (Enter Password)", "promptUnlockSheet")
    .addItem("🔒 Lock Sheet Now", "lockSheetNow")
    .addToUi();
}

function promptUnlockSheet() {
  const ui = SpreadsheetApp.getUi();
  const response = ui.prompt(
    "Security Verification",
    "Enter Admin Password to Unlock and Edit cells:",
    ui.ButtonSet.OK_CANCEL
  );

  if (response.getSelectedButton() === ui.Button.OK) {
    const enteredPassword = response.getResponseText().trim();
    if (enteredPassword === ADMIN_PASSWORD) {
      unlockSheetNow();
      ui.alert("✅ Success", "Sheet is UNLOCKED! You can now edit the cells.\nRemember to click '🔒 Lock Sheet Now' after editing.", ui.ButtonSet.OK);
    } else {
      ui.alert("❌ Access Denied", "Incorrect Password! Cells remain locked.", ui.ButtonSet.OK);
    }
  }
}

function unlockSheetNow() {
  const sheet = getOrCreateSheet();
  const protections = sheet.getProtections(SpreadsheetApp.ProtectionType.SHEET);
  protections.forEach(p => p.remove());
}

function lockSheetNow() {
  const sheet = getOrCreateSheet();
  // Remove duplicate protections first
  const protections = sheet.getProtections(SpreadsheetApp.ProtectionType.SHEET);
  protections.forEach(p => p.remove());

  // Apply fresh strict protection
  const protection = sheet.protect().setDescription("Locked by Admin Password");
  const me = Session.getEffectiveUser();
  protection.addEditor(me);
  protection.removeEditors(protection.getEditors());
  if (protection.canDomainEdit()) {
    protection.setDomainEdit(false);
  }

  try {
    SpreadsheetApp.getUi().alert("🔒 Sheet is now LOCKED! Nobody can edit without password.");
  } catch (e) {
    // Silent for background calls
  }
}

// Header columns in order
const HEADERS = [
  "Loan ID",
  "Status",
  "Center Name",
  "Member Name",
  "Member No / ID",
  "First Cycle RG Number",
  "Staff ID",
  "Staff Name",
  "Mobile No",
  "Aadhar No",
  "CIBIL Score",
  "Date of Birth",
  "Gender",
  "Religion",
  "Marital Status",
  "Member Work",
  "Annual Income",
  "Email",
  "Address",
  "Pincode",
  "House Type",
  "Nominee Name",
  "Nominee Relationship",
  "Nominee Mobile",
  "Nominee DOB",
  "Nominee Gender",
  "Nominee Religion",
  "Nominee Marital Status",
  "Nominee Business",
  "Member Photo Preview",
  "Member Photo",
  "Member Aadhaar Front",
  "Member Aadhaar Back",
  "Nominee Aadhaar Front",
  "Nominee Aadhaar Back",
  "PAN Card",
  "Field Verification Form",
  "Applicant Signature",
  "Bank Passbook",
  "Created At",
  "Last Updated"
];

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME, 0);
  }
  
  // Setup headers if not present
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setBackground("#1E293B");
    headerRange.setFontColor("#FFFFFF");
    headerRange.setFontWeight("bold");
    headerRange.setFontSize(10);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function formatHyperlink(url, label) {
  if (!url || typeof url !== 'string' || !url.startsWith("http")) return "";
  const cleanUrl = url.replace(/"/g, '""');
  return '=HYPERLINK("' + cleanUrl + '", "' + label + '")';
}

function formatImageThumb(url) {
  if (!url || typeof url !== 'string' || !url.startsWith("http")) return "";
  const cleanUrl = url.replace(/"/g, '""');
  return '=IMAGE("' + cleanUrl + '", 1)';
}

function mapRowData(loan) {
  // Use LN number (member_no) as the primary Loan ID if available
  const loanId = loan.member_no || loan.memberNo || loan.loanAppId || (loan.id ? "APP-" + loan.id : "");
  const now = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

  return [
    loanId,
    loan.status || "PENDING",
    loan.center_name || loan.centerName || "",
    loan.member_name || loan.memberName || loan.person_name || loan.personName || "",
    loan.member_no || loan.memberNo || (loan.member_id ? "MB-" + loan.member_id : ""),
    loan.first_cycle_rg_number || loan.firstCycleRgNumber || "",
    loan.staff_id || loan.staffId || "",
    loan.staff_name || loan.staffName || "",
    loan.mobile_no || loan.mobileNo || "",
    loan.aadhar_no || loan.aadharNo || "",
    loan.member_cibil || loan.memberCibil || "",
    loan.date_of_birth || loan.dateofbirth || "",
    loan.gender || "",
    loan.religion || "",
    loan.marital_status || loan.maritalStatus || "",
    loan.member_work || loan.memberwork || "",
    loan.annual_income || loan.annualIncome || "",
    loan.member_email || loan.memberEmail || "",
    loan.address || "",
    loan.pincode || "",
    loan.house_type || loan.houseType || "",
    loan.nominee_name || loan.nomineeName || "",
    loan.nominee_relationship || loan.nomineeRelationship || "",
    loan.nominee_mobile || loan.nomineeMobile || "",
    loan.nominee_dob || loan.nomineeDob || "",
    loan.nominee_gender || loan.nomineeGender || "",
    loan.nominee_religion || loan.nomineeReligion || "",
    loan.nominee_marital_status || loan.nomineeMaritalStatus || "",
    loan.nominee_business || loan.nomineeBusiness || "",
    formatImageThumb(loan.member_photo_url || loan.memberPhotoUrl),
    formatHyperlink(loan.member_photo_url || loan.memberPhotoUrl, "View Photo"),
    formatHyperlink(loan.member_aadhaar_front_url || loan.memberAadhaarFrontUrl, "View Aadhaar Front"),
    formatHyperlink(loan.member_aadhaar_back_url || loan.memberAadhaarBackUrl, "View Aadhaar Back"),
    formatHyperlink(loan.nominee_aadhaar_front_url || loan.nomineeAadhaarFrontUrl, "View Nominee Aadhaar Front"),
    formatHyperlink(loan.nominee_aadhaar_back_url || loan.nomineeAadhaarBackUrl, "View Nominee Aadhaar Back"),
    formatHyperlink(loan.pan_card_url || loan.panCardUrl, "View PAN Card"),
    formatHyperlink(loan.form_image_url || loan.formImageUrl, "View Field Verification Form"),
    formatHyperlink(loan.signature_url || loan.signatureUrl, "View Signature"),
    formatHyperlink(loan.passbook_image_url || loan.passbookImageUrl, "View Passbook"),
    loan.created_at || loan.createdAt || now,
    now
  ];
}

function syncSingleLoan(loan) {
  const sheet = getOrCreateSheet();
  const loanId = loan.loanAppId || (loan.id ? "APP-" + loan.id : "");
  const rowData = mapRowData(loan);

  const lastRow = sheet.getLastRow();
  let foundRow = -1;

  if (lastRow > 1 && loanId) {
    const idColumn = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < idColumn.length; i++) {
      if (idColumn[i][0] && idColumn[i][0].toString().trim() === loanId.toString().trim()) {
        foundRow = i + 2;
        break;
      }
    }
  }

  if (foundRow > 0) {
    sheet.getRange(foundRow, 1, 1, rowData.length).setValues([rowData]);
  } else {
    sheet.appendRow(rowData);
  }
}

function syncBatchLoans(loans) {
  if (!loans || !Array.isArray(loans) || loans.length === 0) return;
  const sheet = getOrCreateSheet();
  
  // SAFETY CHECK: If incoming data is empty or corrupted, NEVER touch existing sheet data!
  const lastRow = sheet.getLastRow();
  if (loans.length < 5 && lastRow > 10) {
    Logger.log("Safety guard: Refusing to overwrite large sheet with tiny/suspicious batch.");
    return;
  }

  // Update existing rows or append new rows without wiping the sheet
  const existingIds = [];
  if (lastRow > 1) {
    const idColumn = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < idColumn.length; i++) {
      existingIds.push({ row: i + 2, id: idColumn[i][0] ? idColumn[i][0].toString().trim() : "" });
    }
  }

  const rowsToAppend = [];

  loans.forEach(loan => {
    const loanId = loan.member_no || loan.memberNo || loan.loanAppId || (loan.id ? "APP-" + loan.id : "");
    const rowData = mapRowData(loan);
    const match = existingIds.find(e => e.id && loanId && e.id === loanId.toString().trim());

    if (match) {
      sheet.getRange(match.row, 1, 1, rowData.length).setValues([rowData]);
    } else {
      rowsToAppend.push(rowData);
    }
  });

  if (rowsToAppend.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, rowsToAppend.length, HEADERS.length).setValues(rowsToAppend);
  }
}

function deleteLoansFromSheet(loanIds) {
  if (!loanIds || !Array.isArray(loanIds) || loanIds.length === 0) return;
  const sheet = getOrCreateSheet();
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return;

  const targetIds = loanIds.map(id => id.toString().startsWith("APP-") ? id.toString() : "APP-" + id);
  const idColumn = sheet.getRange(2, 1, lastRow - 1, 1).getValues();

  // Iterate backwards so row deletion indices don't shift
  for (let i = idColumn.length - 1; i >= 0; i--) {
    const rowId = idColumn[i][0] ? idColumn[i][0].toString().trim() : "";
    if (targetIds.includes(rowId)) {
      sheet.deleteRow(i + 2);
    }
  }
}

function doPost(e) {
  try {
    const contents = e.postData ? e.postData.contents : "{}";
    const data = JSON.parse(contents);

    if (data.action === "sync_batch") {
      syncBatchLoans(data.loans);
      return ContentService.createTextOutput(JSON.stringify({ success: true, count: data.loans.length }))
        .setMimeType(ContentService.MimeType.JSON);
    } else if (data.action === "delete_loans") {
      deleteLoansFromSheet(data.loanIds);
      return ContentService.createTextOutput(JSON.stringify({ success: true, message: "Loans deleted from Sheet" }))
        .setMimeType(ContentService.MimeType.JSON);
    } else {
      syncSingleLoan(data);
      return ContentService.createTextOutput(JSON.stringify({ success: true, message: "Loan updated in Sheet" }))
        .setMimeType(ContentService.MimeType.JSON);
    }
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  return ContentService.createTextOutput("Google Sheets Loan Webhook is Active!").setMimeType(ContentService.MimeType.TEXT);
}

// Optional Hourly Sync Trigger: Automatically pulls latest DB changes every hour
function hourlySyncFromDatabase() {
  const backendUrl = "https://ojhxryeefkzhgwxwgsxj.supabase.co/functions/v1/loan-application-api/api/sync-google-sheet";
  try {
    UrlFetchApp.fetch(backendUrl, {
      method: "post",
      muteHttpExceptions: true
    });
    Logger.log("Hourly sync triggered successfully.");
  } catch (e) {
    Logger.log("Hourly sync error: " + e.message);
  }
}

// Lightweight Keep-Alive Ping: Set an Apps Script Time-driven Trigger every 5 or 10 minutes
// so Render free-tier never spins down after 15 minutes of inactivity.
function keepServerAwake() {
  const healthUrl = "https://ojhxryeefkzhgwxwgsxj.supabase.co/functions/v1/loan-application-api/health";
  try {
    const res = UrlFetchApp.fetch(healthUrl, {
      method: "get",
      muteHttpExceptions: true
    });
    Logger.log("Keep-alive status: " + res.getResponseCode());
  } catch (e) {
    Logger.log("Keep-alive error: " + e.message);
  }
}
