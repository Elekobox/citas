/**
 * Citas peluquería · Elekobox
 * Backend en Google Sheets + Apps Script. Una hoja por peluquería.
 * 1) Ejecuta setup() una vez (crea las pestañas con datos de ejemplo).
 * 2) Implementar > Nueva implementación > Aplicación web
 *    Ejecutar como: Yo · Quién tiene acceso: Cualquier usuario.
 * 3) Copia la URL /exec en salones.json de la web.
 */
const TZ = Session.getScriptTimeZone() || 'Europe/Madrid';
const H = {
  Ajustes: ['clave', 'valor'],
  Profesionales: ['id', 'nombre', 'especialidad', 'color'],
  Servicios: ['nombre', 'precio', 'minutos'],
  Citas: ['id', 'creada', 'dia', 'hora', 'profesional', 'servicio', 'precio', 'minutos', 'nombre', 'telefono', 'estado', 'origen']
};

function setup() {
  const ss = SpreadsheetApp.getActive();
  const datos = {
    Ajustes: [['nombre', 'Peluquería Mareira'], ['whatsapp', '34600000000'], ['direccion', 'Rúa do Porto 3, Foz'],
      ['manana', '09:30-13:30'], ['tarde', '16:00-20:00'], ['cerrado', 'domingo'], ['dias_reserva', '21'], ['pin', String(Math.floor(1000 + Math.random() * 9000))]],
    Profesionales: [['p1', 'Lucía', 'Color y mechas', '#c2185b'], ['p2', 'Andrés', 'Corte y barba', '#6a1b9a'], ['p3', 'Noa', 'Peinados y recogidos', '#e65100']],
    Servicios: [['Corte mujer', 18, 45], ['Corte hombre', 12, 30], ['Corte y barba', 17, 45], ['Tinte raíz', 30, 60], ['Mechas', 55, 90], ['Lavar y peinar', 14, 30], ['Recogido', 35, 60]],
    Citas: []
  };
  Object.keys(H).forEach(n => {
    let sh = ss.getSheetByName(n);
    if (!sh) sh = ss.insertSheet(n);
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, H[n].length).setValues([H[n]]).setFontWeight('bold');
      sh.setFrozenRows(1);
      sh.getRange('A:Z').setNumberFormat('@');
      if (n === 'Servicios') sh.getRange('B:C').setNumberFormat('0.##');
      if (datos[n].length) sh.getRange(2, 1, datos[n].length, H[n].length).setValues(datos[n].map(r => r.map(String)));
    }
  });
  const s1 = ss.getSheetByName('Hoja 1') || ss.getSheetByName('Sheet1');
  if (s1 && s1.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s1);
  Logger.log('Listo. PIN del panel: ' + ajustes_().pin);
}

/* ---------- utilidades ---------- */
function txt_(v, f) { return v instanceof Date ? Utilities.formatDate(v, TZ, f) : String(v == null ? '' : v).trim(); }
function filas_(n) {
  const sh = SpreadsheetApp.getActive().getSheetByName(n);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, H[n].length).getValues();
}
function ajustes_() { const o = {}; filas_('Ajustes').forEach(r => { if (r[0]) o[txt_(r[0])] = txt_(r[1], 'HH:mm'); }); return o; }
function pros_() { return filas_('Profesionales').filter(r => r[0] && r[1]).map(r => ({ id: txt_(r[0]), nom: txt_(r[1]), rol: txt_(r[2]), c: txt_(r[3]) || '#5b1530' })); }
function svcs_() { return filas_('Servicios').filter(r => r[0]).map(r => ({ n: txt_(r[0]), p: Number(String(r[1]).replace(',', '.')) || 0, m: parseInt(r[2], 10) || 30 })); }
function citas_() {
  return filas_('Citas').filter(r => r[0]).map(r => ({
    id: txt_(r[0]), creada: txt_(r[1], "yyyy-MM-dd'T'HH:mm"), dia: txt_(r[2], 'yyyy-MM-dd'), h: txt_(r[3], 'HH:mm'), pro: txt_(r[4]), svc: txt_(r[5]),
    precio: Number(String(r[6]).replace(',', '.')) || 0, min: parseInt(r[7], 10) || 30, nom: txt_(r[8]), tel: txt_(r[9]), est: txt_(r[10]) || 'ok', origen: txt_(r[11])
  }));
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function hoy_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function pinOk_(pin) { const p = ajustes_().pin; return !!p && String(pin || '') === p; }
function ocupa_(c) { return c.est !== 'cancel'; }

/* ---------- API ---------- */
function doGet(e) {
  try {
    const q = (e && e.parameter) || {};
    if (q.a === 'agenda') {
      if (!pinOk_(q.pin)) return out_({ error: 'pin' });
      const d = q.dia || hoy_();
      const todas = citas_();
      return out_({ ok: true, citas: todas.filter(c => c.dia === d), app: todas.filter(c => c.origen === 'app' && c.creada.slice(0, 10) === hoy_()).length });
    }
    const a = ajustes_(); delete a.pin;
    const hoy = hoy_();
    const ocupado = citas_().filter(c => ocupa_(c) && c.dia >= hoy).map(c => ({ dia: c.dia, h: c.h, pro: c.pro }));
    return out_({ ok: true, negocio: a, pros: pros_(), svcs: svcs_(), ocupado: ocupado, hoy: hoy });
  } catch (err) { return out_({ error: String(err) }); }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const b = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    lock.waitLock(10000);
    const sh = SpreadsheetApp.getActive().getSheetByName('Citas');
    if (b.a === 'reservar') {
      const pro = pros_().find(p => p.id === b.pro);
      const svc = svcs_().find(s => s.n === b.svc);
      const nom = String(b.nom || '').trim().slice(0, 60);
      const tel = String(b.tel || '').replace(/\D/g, '').slice(0, 15);
      const panel = b.pin !== undefined && pinOk_(b.pin);
      if (b.pin !== undefined && !panel) return out_({ error: 'pin' });
      if (!pro || !svc || nom.length < 2 || (!panel && tel.length < 9)) return out_({ error: 'datos' });
      if (!/^\d{4}-\d\d-\d\d$/.test(b.dia || '') || !/^\d\d:\d\d$/.test(b.h || '') || b.dia < hoy_()) return out_({ error: 'fecha' });
      if (citas_().some(c => ocupa_(c) && c.dia === b.dia && c.h === b.h && c.pro === pro.id)) return out_({ error: 'ocupado' });
      const id = 'c' + Date.now().toString(36);
      sh.appendRow([id, Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd'T'HH:mm"), b.dia, b.h, pro.id, svc.n, String(svc.p), String(svc.m), nom, tel, 'ok', panel ? 'panel' : 'app']);
      return out_({ ok: true, id: id });
    }
    if (b.a === 'estado') {
      if (!pinOk_(b.pin)) return out_({ error: 'pin' });
      if (['ok', 'done', 'cancel'].indexOf(b.est) < 0) return out_({ error: 'estado' });
      const ids = sh.getLastRow() < 2 ? [] : sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
      const i = ids.findIndex(r => txt_(r[0]) === b.id);
      if (i < 0) return out_({ error: 'no existe' });
      sh.getRange(i + 2, 11).setValue(b.est);
      return out_({ ok: true });
    }
    return out_({ error: 'accion' });
  } catch (err) { return out_({ error: String(err) }); }
  finally { try { lock.releaseLock(); } catch (x) {} }
}
