// worker.js — runs XLSX parsing off the main thread
// Loaded via new Worker(chrome.runtime.getURL('worker.js'))

importScripts('xlsx.full.min.js');

self.onmessage = function(e) {
  try {
    var buf  = e.data.buf;
    var wb   = XLSX.read(buf, { type: 'array', dense: true });
    var ws   = wb.Sheets[wb.SheetNames[0]];
    var data = XLSX.utils.sheet_to_json(ws, { defval: '' });
    self.postMessage({ ok: true, data: data });
  } catch (err) {
    self.postMessage({ ok: false, error: err.message });
  }
};
