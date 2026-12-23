/* De un nick a su cuenta: si existe, cómo se escribe y qué skin lleva. Si la tienda está unida al servidor de NuviaMC se lo pregunta a él; si no,
   a los buscadores públicos de skins. En la vista previa de Claude no se puede pedir nada fuera y sale un personaje de muestra. */
'use strict';
const Cuenta = (() => {
  const JAVA = /^\w{1,16}$/, BEDROCK = /^\.[\p{L}\p{M}\p{N}_]{1,15}$/u;
  /** Lo que escribe la gente → cómo se llama en el servidor. En Bedrock el nombre empieza siempre por un punto y los espacios son guiones bajos. */
  const nombre = (texto, bedrock) => { let t = texto.trim(); if (!bedrock) return t; t = t.replace(/^\.+/, '').replace(/#/g, '').trim().replace(/\s+/g, '_'); return t && '.' + [...t].slice(0, 15).join(''); };
  const vale = n => JAVA.test(n) || BEDROCK.test(n), bedrock = n => n.startsWith('.');

  const claude = !!window.claude || /(^|\.)claude(usercontent)?\.(ai|com)$/.test(location.hostname);
  const pide = async (u, ms = 7000, manda) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { return await fetch(u, {signal: c.signal, headers: {accept: 'application/json'}, ...(manda && {method: 'POST', body: JSON.stringify(manda)})}); } finally { clearTimeout(t); } };
  const json = async (u, ms, manda) => { const r = await pide(u, ms, manda); return {ok: r.ok, estado: r.status, d: await r.json().catch(() => null)}; };
  const imagen = (u, ms = 7000) => new Promise(listo => { const i = new Image(), t = setTimeout(() => { i.src = ''; listo(null); }, ms); i.crossOrigin = 'anonymous'; i.onload = () => { clearTimeout(t); try { listo(Personaje.lee(i)); } catch { listo(null); } }; i.onerror = () => { clearTimeout(t); listo(null); }; i.src = u; });
  const primera = async (...urls) => { for (const u of urls) { const s = u && await imagen(u); if (s) return s; } return null; };
  const https = u => typeof u === 'string' ? u.replace(/^http:/, 'https:') : '';

  /* ── Sin servidor: buscadores públicos ── */
  const publica = {
    async java(n) {
      const r = await json('https://playerdb.co/api/player/minecraft/' + encodeURIComponent(n)).catch(() => null), p = r?.d?.data?.player;
      if (r?.d?.code === 'minecraft.invalid_username') return {nombre: n, existe: false, skin: null};
      const quien = JAVA.test(p?.username || '') ? p.username : n;
      return {nombre: quien, existe: p ? true : null, skin: await primera(p && https(p.skin_texture), 'https://minotar.net/skin/' + quien, 'https://mc-heads.net/skin/' + quien)};
    },
    async bedrock(n) {
      // GeyserMC conoce a quien haya entrado alguna vez en un servidor con Geyser, que es quien tiene skin; de los demás, PlayerDB dice si existen
      const quien = encodeURIComponent(n.slice(1).replace(/_/g, ' ')), g = await json('https://api.geysermc.org/v2/xbox/xuid/' + quien).catch(() => null); let id = String(g?.d?.xuid || '');
      if (!/^\d+$/.test(id)) { const r = await json('https://playerdb.co/api/player/xbox/' + quien).catch(() => null); if (r?.d?.code === 'xbox.not_found') return {nombre: n, existe: false, skin: null}; id = String(r?.d?.data?.player?.id || ''); }
      if (!/^\d+$/.test(id)) return {nombre: n, existe: null, skin: null};
      const s = await json('https://api.geysermc.org/v2/skin/' + id).catch(() => null), t = s?.d?.texture_id;
      return {nombre: n, existe: true, skin: /^[0-9a-f]+$/.test(t || '') ? await primera('https://textures.minecraft.net/texture/' + t) : null};
    }
  };

  /* ── Con servidor: lo sabe todo él ── */
  let unida = null;
  const propia = async n => {
    const r = await json('api/cuenta?nick=' + encodeURIComponent(n)); if (!r.ok || !r.d) throw new Error('sin respuesta'); const d = r.d;
    return {nombre: vale(d.nick || '') ? d.nick : n, existe: d.existe ?? null, skin: d.skin ? await primera('api/skin/' + encodeURIComponent(d.nick || n) + '.png?v=' + encodeURIComponent(d.skin)) : null, aqui: d.aqui ?? null, rango: d.rango || null, discord: d.discord ?? null};
  };

  const muestras = {};
  const visto = new Map();
  /** {nombre, existe: sí, no o null si no se sabe, skin o null, y si está unida al servidor: aqui, rango y discord}. */
  const busca = n => {
    const k = n.toLowerCase(); if (visto.has(k)) return visto.get(k);
    const p = (async () => {
      if (claude) { const m = muestras[k] && await imagen(muestras[k]); return {nombre: n, existe: m ? true : null, skin: m || null, muestra: true}; }
      if (unida) try { return await propia(n); } catch { return {nombre: n, existe: null, skin: null}; }
      return publica[bedrock(n) ? 'bedrock' : 'java'](n);
    })();
    visto.set(k, p); p.then(r => { if (r.existe === null && !claude) visto.delete(k); }, () => visto.delete(k)); return p;
  };
  /** ¿La está sirviendo el servidor de NuviaMC? Lo que diga de sí mismo, o null. */
  const une = async () => { if (true || !/^https?:$/.test(location.protocol)) return null; try { const r = await json('api/estado', 4000); unida = r.ok && r.d?.nuviamc ? r.d : null; } catch { unida = null; } return unida; };
  return {nombre, vale, bedrock, busca, une, olvida: n => visto.delete(n.toLowerCase()), json, claude, get unida() { return unida; }};
})();
