/* =========================================================
   REGEX LAB — WORKER
   Chấm biểu thức ở một luồng riêng. Nếu biểu thức quay lui quá lâu, ui.js
   sẽ terminate() worker này rồi tạo cái mới — trang không bao giờ bị treo.
   ========================================================= */
/* global importScripts, RegexEngine, RegexLevels */
'use strict';
importScripts('engine.js', 'levels.js');

self.onmessage = function (e) {
  const { seq, id, src } = e.data;
  const level = RegexLevels.LEVELS.find(l => l.id === id);
  const res = level
    ? RegexEngine.evaluate(level, src)
    : { ok: false, empty: false, error: 'Không tìm thấy màn.', pos: [], neg: [], passed: 0, total: 0, solved: false };
  self.postMessage({ seq, res });
};
self.postMessage({ ready: true });
