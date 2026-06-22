/**
 * お問い合わせフォーム → スプレッドシート連携
 *
 * 【セットアップ手順】
 * 1. Googleスプレッドシートを新規作成
 * 2. スプレッドシートのURLからIDをコピー
 *    例: https://docs.google.com/spreadsheets/d/【ここがID】/edit
 * 3. 下の SPREADSHEET_ID に貼り付け（必須）
 * 4. 拡張機能 → Apps Script を開き、このコードを貼り付け
 * 5. 関数「setupSheet」を選択して実行（初回のみ・権限承認が必要）
 * 6. デプロイ → 新しいデプロイ → 種類: ウェブアプリ
 *    - 実行ユーザー: 自分
 *    - アクセスできるユーザー: 全員
 * 7. 表示されたWebアプリURLを script.js の GAS_ENDPOINT に設定
 * 8. コード変更後は必ず「新しいデプロイ」で再デプロイすること
 */

const SPREADSHEET_ID = 'YOUR_SPREADSHEET_ID_HERE';
const SHEET_NAME = 'お問い合わせ';

/**
 * POSTリクエストを受け取り、スプレッドシートに記録する
 */
function doPost(e) {
  const lock = LockService.getScriptLock();

  try {
    lock.waitLock(10000);

    if (SPREADSHEET_ID === 'YOUR_SPREADSHEET_ID_HERE' || !SPREADSHEET_ID) {
      throw new Error('SPREADSHEET_ID が未設定です。Code.gs を編集してください。');
    }

    const data = parseRequestData_(e);

    if (!data.name || !data.email || !data.message) {
      throw new Error('必須項目が不足しています。');
    }

    const sheet = getSheet_();
    const row = [
      new Date(),
      data.name,
      data.email,
      data.cafeName || '',
      data.plan || '',
      data.message
    ];

    sheet.appendRow(row);
    const rowNumber = sheet.getLastRow();

    Logger.log('記録完了: 行' + rowNumber + ' / ' + JSON.stringify(data));

    return createJsonResponse_({
      status: 'success',
      row: rowNumber
    });
  } catch (error) {
    Logger.log('エラー: ' + error.message);
    return createJsonResponse_({
      status: 'error',
      message: error.message
    });
  } finally {
    lock.releaseLock();
  }
}

/**
 * 動作確認用（ブラウザでURLを開くと {"status":"ok"} が表示される）
 */
function doGet() {
  return createJsonResponse_({ status: 'ok' });
}

/**
 * 初回セットアップ：シートとヘッダー行を作成
 * Apps Scriptエディタから手動で1回実行してください
 */
function setupSheet() {
  if (SPREADSHEET_ID === 'YOUR_SPREADSHEET_ID_HERE' || !SPREADSHEET_ID) {
    throw new Error('SPREADSHEET_ID を設定してから setupSheet を実行してください。');
  }

  const sheet = getSheet_();
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, 6).setFontWeight('bold').setBackground('#FAF6F0');
  sheet.setColumnWidth(1, 160);
  sheet.setColumnWidth(2, 120);
  sheet.setColumnWidth(3, 200);
  sheet.setColumnWidth(4, 150);
  sheet.setColumnWidth(5, 150);
  sheet.setColumnWidth(6, 400);
}

/**
 * テスト用：Apps Scriptエディタから実行してスプレッドシート書き込みを確認
 */
function testWrite() {
  const e = {
    parameter: {
      name: 'テスト太郎',
      email: 'test@example.com',
      cafeName: 'テストカフェ',
      plan: 'ライトプラン',
      message: 'GASからのテスト書き込み'
    }
  };
  const result = doPost(e);
  Logger.log(result.getContent());
}

function parseRequestData_(e) {
  if (e.postData && e.postData.contents) {
    const type = (e.postData.type || '').toLowerCase();

    if (type.indexOf('application/json') !== -1 || type.indexOf('text/plain') !== -1) {
      return JSON.parse(e.postData.contents);
    }
  }

  return {
    name: (e.parameter && e.parameter.name) || '',
    email: (e.parameter && e.parameter.email) || '',
    cafeName: (e.parameter && e.parameter.cafeName) || '',
    plan: (e.parameter && e.parameter.plan) || '',
    message: (e.parameter && e.parameter.message) || ''
  };
}

function getSheet_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(['送信日時', 'お名前', 'メールアドレス', 'カフェ名', '希望プラン', 'ご相談内容']);
  }

  return sheet;
}

function createJsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
