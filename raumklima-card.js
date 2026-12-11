/**
 * Raumklima Card 2.0.0 — Community / Forum Edition
 * Home Assistant Custom Lovelace Card (Zero external dependencies)
 * Features:
 * - Visual UI Editor with selectable HA entities (ha-selector)
 * - Per-room & header image assignment (URL, /local/... path, or quick image upload)
 * - 3 image display modes: avatar, wide preview, subtle row banner
 * - Optional humidity sensor per room
 * - Interactive 24h–168h SVG history charts with hover/pin tooltip
 * - Auto Light/Dark mode & responsive container layout
 */
(() => {
  'use strict';

  const VERSION = '2.0.0';
  const TYPE = 'raumklima-card';
  const EDITOR_TYPE = 'raumklima-card-editor';

  if (customElements.get(TYPE)) return;

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const fmt = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const TEMP_KEYS = ['cold', 'cool', 'mild', 'warm', 'hot'];
  const HUM_KEYS = ['dry', 'normal', 'raised', 'high'];
  const HUM_LABELS = ['Trocken', 'Im Bereich', 'Erhöht', 'Hoch'];
  const DEFAULT_TEMP_THRESHOLDS = [18, 20, 23, 25];
  const DEFAULT_HUM_THRESHOLDS = [40, 60, 70];

  const CARD_CSS = `
    :host{
      display:block;width:100%;
      --rk-bg:var(--ha-card-background,var(--card-background-color,#fff));
      --rk-text:var(--primary-text-color,#18232d);
      --rk-muted:var(--secondary-text-color,#607080);
      --rk-border:var(--divider-color,#dfe6ec);
      --rk-panel:var(--secondary-background-color,#f3f6f8);
      --rk-cold:#226ab6;--rk-cool:#087d8b;--rk-mild:#167747;--rk-warm:#a95c0e;--rk-hot:#bc3c47;
      --rk-dry:var(--rk-cold);--rk-normal:var(--rk-mild);--rk-raised:var(--rk-warm);--rk-high:var(--rk-hot);
      --rk-line-temperature:#a95c0e;--rk-line-humidity:#226ab6;
      font-family:var(--paper-font-body1_-_font-family,Roboto,system-ui,sans-serif)
    }
    :host([data-dark]){
      --rk-cold:#7bbaff;--rk-cool:#6cdae2;--rk-mild:#68d6a1;--rk-warm:#f3b96b;--rk-hot:#fa8f96;
      --rk-line-temperature:#f3b96b;--rk-line-humidity:#7bbaff
    }
    *{box-sizing:border-box}
    ha-card{display:block;width:100%;position:relative;background:var(--rk-bg);color:var(--rk-text);border-radius:var(--ha-card-border-radius,22px);overflow:hidden}
    button,select{font:inherit;color:inherit}
    button{-webkit-tap-highlight-color:transparent;cursor:pointer}
    button:focus-visible,select:focus-visible{outline:2px solid var(--primary-color,#03a9f4);outline-offset:2px}
    button:hover{background:var(--rk-panel)}
    .content{padding:20px 18px 15px;container-type:inline-size}
    .header{display:flex;gap:12px;align-items:center;margin-bottom:18px}
    .home-icon{height:44px;width:44px;flex:none;display:grid;place-items:center;border-radius:14px;background:color-mix(in srgb,var(--rk-mild) 12%,var(--rk-bg));color:var(--rk-mild);overflow:hidden}
    .home-icon ha-icon{--mdc-icon-size:25px}
    .home-icon img{width:100%;height:100%;object-fit:cover;display:block}
    h2{font-size:21px;line-height:1.3;font-weight:600;letter-spacing:-.3px;margin:0 0 2px}
    .subtitle{font-size:12px;color:var(--rk-muted)}
    .empty-state{padding:24px 16px;text-align:center;background:var(--rk-panel);border-radius:14px;color:var(--rk-muted);font-size:13px;line-height:1.5}
    .empty-state ha-icon{--mdc-icon-size:32px;display:block;margin:0 auto 8px;color:var(--rk-mild)}
    .layout{display:block}
    .columns,.room-row{display:grid;grid-template-columns:minmax(0,1fr) 92px 94px;gap:7px;align-items:center}
    .columns{font-size:11px;color:var(--rk-muted);padding:0 0 9px}
    .columns span:not(:first-child){text-align:right}
    .room-row{position:relative;min-height:64px;border-top:1px solid var(--rk-border);overflow:hidden;border-radius:0}
    .room-row.style-banner{border-radius:12px;margin-top:6px;border-top:0;border:1px solid var(--rk-border);padding:0 10px 0 12px;min-height:68px;background:var(--rk-bg)}
    .room-row.style-banner .room-bg{position:absolute;inset:0;width:58%;height:100%;object-fit:cover;opacity:.22;pointer-events:none;mask-image:linear-gradient(to right,rgba(0,0,0,1) 25%,rgba(0,0,0,0) 100%);-webkit-mask-image:linear-gradient(to right,rgba(0,0,0,1) 25%,rgba(0,0,0,0) 100%)}
    :host([data-dark]) .room-row.style-banner .room-bg{opacity:.28}
    .room-row.style-banner > *:not(.room-bg){position:relative;z-index:1}
    .room-name{font-size:14px;font-weight:500;display:flex;gap:10px;align-items:center;min-width:0;overflow-wrap:anywhere}
    .room-name ha-icon{--mdc-icon-size:20px;color:var(--rk-muted);flex:none}
    .room-media{flex:none;display:grid;place-items:center;overflow:hidden;background:var(--rk-panel);border:1px solid var(--rk-border)}
    .room-media.avatar{width:38px;height:38px;border-radius:11px}
    .room-media.card{width:54px;height:38px;border-radius:9px}
    .room-media img{width:100%;height:100%;object-fit:cover;display:block}
    .room-media.fallback-only{background:transparent;border-color:transparent;width:auto;height:auto}
    .metric{background:transparent;border:0;border-radius:7px;padding:8px 0 8px 4px;min-height:52px;text-align:right;font-variant-numeric:tabular-nums}
    .metric:disabled{cursor:default}
    .metric:disabled:hover{background:transparent}
    .temp{font-size:23px;font-weight:500;letter-spacing:-.6px;color:var(--rk-muted)}
    .unit{font-size:13px;font-weight:400;letter-spacing:0;margin-left:2px;color:inherit}
    .humidity{display:flex;flex-direction:column;align-items:flex-end;justify-content:center;gap:4px}
    .humidity-value{font-size:18px;font-weight:500;line-height:1.2}
    .humidity-label{font-size:11px;color:var(--rk-muted);display:flex;gap:5px;align-items:center;line-height:1.2;white-space:nowrap}
    .humidity-label[hidden]{display:none}
    .dot{width:6px;height:6px;flex:none;background:var(--state-color,var(--rk-muted));border-radius:50%}
    .warmest{display:flex;align-items:center;gap:11px;width:100%;min-height:65px;background:var(--rk-panel);border:0;border-radius:13px;padding:13px;margin-top:14px;text-align:left}
    .warmest:disabled{cursor:default}
    .warmest ha-icon{color:var(--rk-warm);--mdc-icon-size:23px;flex:none}
    .warmest-thumb{width:36px;height:36px;border-radius:10px;object-fit:cover;flex:none;border:1px solid var(--rk-border);display:none}
    .warmest-label{display:flex;flex-direction:column;gap:4px;font-size:11px;color:var(--rk-muted)}
    .warmest-label strong{font-size:14px;color:var(--rk-text);font-weight:500}
    .warmest-value{font-size:22px;font-weight:500;font-variant-numeric:tabular-nums;white-space:nowrap;letter-spacing:-.4px;margin-left:auto}
    .history{position:relative;margin-top:22px;padding-top:17px;border-top:1px solid var(--rk-border)}
    .history-header{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:8px}
    .history-title{font-size:15px;font-weight:500;display:flex;align-items:center;gap:8px}
    .history-thumb{width:24px;height:24px;border-radius:7px;object-fit:cover;border:1px solid var(--rk-border);display:none}
    .period{font-size:11px;color:var(--rk-muted);font-weight:400}
    .room-select{font-size:14px;background:var(--rk-panel);border:1px solid var(--rk-border);border-radius:8px;padding:8px;min-height:42px;max-width:100%}
    .chart{display:block;width:100%;height:163px;touch-action:pan-y}
    .chart[hidden]{display:none}
    .chart text{font-family:inherit;font-size:11px;fill:var(--rk-muted)}
    .chart .axis-title{font-size:12px;fill:var(--rk-text)}
    .chart .trace{fill:none;stroke-width:2.3;stroke-linejoin:round;stroke-linecap:round}
    .chart .grid-line{stroke:var(--rk-border);stroke-width:1}
    .chart .guide{stroke:var(--rk-muted);stroke-width:1;pointer-events:none}
    .chart .marker{stroke:var(--rk-bg);stroke-width:2;pointer-events:none}
    .chart .empty{font-size:12px;fill:var(--rk-muted)}
    .history-status{font-size:11px;line-height:1.5;color:var(--rk-muted);margin:4px 0 0;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    .retry{min-height:36px;border:0;background:transparent;border-radius:7px;text-decoration:underline;padding:0 6px;font-size:12px}
    .tooltip{position:absolute;pointer-events:none;z-index:3;border:1px solid var(--rk-border);background:var(--rk-bg);color:var(--rk-text);padding:10px 12px;max-width:220px;border-radius:10px;box-shadow:0 4px 16px #0002;font-size:12px;font-variant-numeric:tabular-nums}
    .tooltip[hidden],.retry[hidden],.tooltip-line[hidden]{display:none}
    .tooltip-time{font-size:11px;color:var(--rk-muted);margin-bottom:7px}
    .tooltip-line{display:flex;justify-content:space-between;gap:17px;margin-top:5px}
    .tooltip-line strong{font-weight:500;white-space:nowrap}
    .tooltip-swatch{display:inline-block;width:13px;border-top:2px solid var(--rk-line-temperature);margin-right:5px;vertical-align:middle}
    .tooltip-swatch.hum{border-color:var(--rk-line-humidity);border-top-style:dashed}
    .history-off{display:none!important}
    @container(min-width:760px){
      .layout.has-history{display:grid;grid-template-columns:minmax(300px,1fr) minmax(380px,1.35fr);gap:24px;align-items:start}
      .layout.has-history .history{margin-top:0;padding-top:0;border-top:0;padding-left:24px;border-left:1px solid var(--rk-border)}
    }
    @container(max-width:340px){
      .columns,.room-row{grid-template-columns:minmax(0,1fr) 80px 80px;gap:5px}
      .room-name{font-size:13px}
      .room-media.avatar{width:30px;height:30px;border-radius:8px}
      .room-media.card{width:40px;height:30px;border-radius:7px}
      .temp{font-size:21px}
      .room-select{font-size:15px;max-width:160px}
      .header{gap:9px}.subtitle{font-size:11px}.home-icon{width:39px;height:39px}h2{font-size:20px}
    }
    @media(prefers-reduced-motion:reduce){*{scroll-behavior:auto}}
  `;

  const EDITOR_CSS = `
    :host{display:block;font-family:var(--paper-font-body1_-_font-family,Roboto,system-ui,sans-serif);color:var(--primary-text-color,#18232d)}
    *{box-sizing:border-box}
    .editor{display:flex;flex-direction:column;gap:16px;padding:4px 0 8px}
    .section{border:1px solid var(--divider-color,#dfe6ec);border-radius:12px;padding:14px;background:var(--card-background-color,#fff)}
    .section-title{font-size:14px;font-weight:600;margin:0 0 12px;display:flex;align-items:center;justify-content:space-between;gap:8px}
    .grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
    .grid-4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
    .grid-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
    @media(max-width:520px){.grid-2,.grid-4,.grid-3{grid-template-columns:1fr}}
    .field{display:flex;flex-direction:column;gap:5px;margin-bottom:10px}
    .field:last-child{margin-bottom:0}
    label{font-size:12px;font-weight:500;color:var(--secondary-text-color,#607080)}
    input[type="text"],input[type="number"],select{
      width:100%;min-height:38px;padding:7px 10px;border-radius:8px;
      border:1px solid var(--divider-color,#cfd8dc);
      background:var(--secondary-background-color,#f5f7f9);
      color:var(--primary-text-color,#18232d);font:inherit;font-size:13px
    }
    input:focus,select:focus{outline:2px solid var(--primary-color,#03a9f4);outline-offset:1px}
    .toggle-row{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:38px;padding:4px 0}
    .toggle-row label{color:var(--primary-text-color,#18232d);font-size:13px;margin:0}
    .room-card{border:1px solid var(--divider-color,#dfe6ec);border-radius:10px;padding:12px;margin-bottom:10px;background:var(--secondary-background-color,#f7f9fb)}
    .room-card-header{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}
    .room-card-title{display:flex;align-items:center;gap:8px;font-weight:600;font-size:13px;min-width:0}
    .room-card-preview{width:28px;height:28px;border-radius:7px;object-fit:cover;border:1px solid var(--divider-color,#cfd8dc);background:var(--card-background-color,#fff);flex:none}
    .room-actions{display:flex;gap:4px;flex:none}
    .icon-btn{
      border:1px solid var(--divider-color,#cfd8dc);background:var(--card-background-color,#fff);
      color:var(--primary-text-color,#18232d);border-radius:7px;width:30px;height:30px;
      display:grid;place-items:center;cursor:pointer;font-size:13px;padding:0
    }
    .icon-btn:hover{background:var(--secondary-background-color,#eef2f5)}
    .icon-btn.danger{color:#c62828}
    .btn{
      border:1px solid var(--primary-color,#03a9f4);background:var(--primary-color,#03a9f4);
      color:#fff;border-radius:8px;padding:8px 14px;font:inherit;font-size:13px;font-weight:500;
      cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px
    }
    .btn.secondary{background:var(--card-background-color,#fff);color:var(--primary-text-color,#18232d);border-color:var(--divider-color,#cfd8dc)}
    .btn.secondary:hover{background:var(--secondary-background-color,#eef2f5)}
    .image-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
    .image-row input[type="text"]{flex:1;min-width:160px}
    .image-preview-box{width:40px;height:40px;border-radius:9px;border:1px solid var(--divider-color,#cfd8dc);overflow:hidden;display:grid;place-items:center;background:var(--card-background-color,#fff);flex:none}
    .image-preview-box img{width:100%;height:100%;object-fit:cover;display:block}
    .hint{font-size:11px;color:var(--secondary-text-color,#607080);line-height:1.4;margin-top:2px}
    details summary{cursor:pointer;font-size:13px;font-weight:600;list-style:none;display:flex;align-items:center;justify-content:space-between}
    details summary::-webkit-details-marker{display:none}
    details[open] summary{margin-bottom:12px}
    ha-selector{display:block;width:100%}
    .file-input{display:none}
  `;

  const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const number = value => {
    if (value === null || value === undefined || typeof value === 'boolean') return null;
    if (typeof value === 'string' && !value.trim()) return null;
    const n = Number(typeof value === 'string' ? value.replace(',', '.') : value);
    return Number.isFinite(n) ? n : null;
  };

  const svgNode = (tag, attrs = {}, text) => {
    const node = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value)));
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const band = (value, thresholds) => {
    const idx = thresholds.findIndex(t => value < t);
    return idx < 0 ? thresholds.length : idx;
  };

  function safeThresholds(value, length, fallback) {
    if (!Array.isArray(value) || value.length !== length) return [...fallback];
    const parsed = value.map(Number);
    if (parsed.some((n, i) => !Number.isFinite(n) || (i > 0 && n <= parsed[i - 1]))) return [...fallback];
    return parsed;
  }

  function CSSSupportsColor(value) {
    return typeof window.CSS?.supports === 'function' && window.CSS.supports('color', value);
  }

  function normalizeHistory(raw, entityIds, start, end) {
    const result = Object.fromEntries(entityIds.map(id => [id, []]));
    if (!Array.isArray(raw)) throw new Error('Unexpected history response');
    raw.forEach(series => {
      if (!Array.isArray(series) || !series.length) return;
      const entityId = series.find(state => state && typeof state.entity_id === 'string')?.entity_id;
      if (!entityIds.includes(entityId)) return;
      const samples = series
        .map(state => ({ t: Date.parse(state.last_updated || state.last_changed), v: number(state.state) }))
        .filter(p => Number.isFinite(p.t) && p.t <= end)
        .sort((a, b) => a.t - b.t);
      const dedup = [];
      samples.forEach(point => {
        if (dedup.length && dedup[dedup.length - 1].t === point.t) dedup[dedup.length - 1] = point;
        else dedup.push(point);
      });
      const before = dedup.filter(point => point.t <= start).at(-1);
      const points = dedup.filter(point => point.t > start);
      if (before) points.unshift({ t: start, v: before.v });
      if (points.length && points.at(-1).t < end) points.push({ t: end, v: points.at(-1).v });
      result[entityId] = points;
    });
    return result;
  }

  function valueAt(points, time) {
    let lo = 0, hi = points.length - 1, found = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (points[mid].t <= time) { found = mid; lo = mid + 1; } else hi = mid - 1;
    }
    return found < 0 ? null : points[found].v;
  }

  function thin(points, limit) {
    if (points.length <= limit) return points;
    const keep = new Set([0, points.length - 1]);
    const chunkSize = Math.ceil(points.length / Math.max(1, Math.floor(limit / 4)));
    for (let offset = 0; offset < points.length; offset += chunkSize) {
      const end = Math.min(points.length, offset + chunkSize);
      let min = -1, max = -1;
      keep.add(offset); keep.add(end - 1);
      for (let i = offset; i < end; i++) {
        if (points[i].v === null) {
          keep.add(i);
          if (i > 0) keep.add(i - 1);
          if (i + 1 < points.length) keep.add(i + 1);
          continue;
        }
        if (min < 0 || points[i].v < points[min].v) min = i;
        if (max < 0 || points[i].v > points[max].v) max = i;
      }
      if (min >= 0) keep.add(min);
      if (max >= 0) keep.add(max);
    }
    return [...keep].sort((a, b) => a - b).map(index => points[index]);
  }

  function resizeImageToDataUrl(file, maxSize = 180, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Datei konnte nicht gelesen werden.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Ungültiges Bildformat.'));
        img.onload = () => {
          const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          try {
            const webp = canvas.toDataURL('image/webp', quality);
            resolve(webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', quality));
          } catch (_) {
            resolve(canvas.toDataURL('image/jpeg', quality));
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* =========================================================================
   * HAUPTKARTE: <raumklima-card>
   * ========================================================================= */
  class RaumklimaCard extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._cache = new Map();
      this._requestSerial = 0;
      this._models = [];
      this._active = false;
      this._resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => this._drawCharts()) : null;
    }

    static getConfigElement() {
      return document.createElement(EDITOR_TYPE);
    }

    static getStubConfig(hass) {
      let tempEntity = '';
      let humEntity = '';
      let roomName = 'Wohnzimmer';

      if (hass && hass.states) {
        const states = Object.values(hass.states);
        const tempState = states.find(s => s.entity_id.startsWith('sensor.') && s.attributes?.device_class === 'temperature');
        const humState = states.find(s => s.entity_id.startsWith('sensor.') && s.attributes?.device_class === 'humidity');
        if (tempState) {
          tempEntity = tempState.entity_id;
          roomName = (tempState.attributes?.friendly_name || 'Wohnzimmer').replace(/\s*(temperatur|temperature|temp)\b.*$/i, '').trim() || 'Wohnzimmer';
        }
        if (humState) humEntity = humState.entity_id;
      }

      return {
        title: 'Raumklima',
        image_style: 'avatar',
        show_history: true,
        history_hours: 24,
        history_refresh: 60,
        rooms: [
          {
            name: roomName,
            temperature: tempEntity,
            humidity: humEntity,
            icon: 'mdi:sofa-outline',
            image: ''
          }
        ]
      };
    }

    setConfig(config) {
      const cfg = config || {};
      const defaults = safeThresholds(cfg.temperature_thresholds, 4, DEFAULT_TEMP_THRESHOLDS);
      const humidityDefaults = safeThresholds(cfg.humidity_thresholds, 3, DEFAULT_HUM_THRESHOLDS);
      const rawRooms = Array.isArray(cfg.rooms) ? cfg.rooms : [];

      const rooms = rawRooms.map((room, index) => {
        const r = room || {};
        return {
          ...r,
          name: (typeof r.name === 'string' && r.name.trim()) ? r.name.trim() : `Raum ${index + 1}`,
          temperature: typeof r.temperature === 'string' ? r.temperature.trim() : '',
          humidity: typeof r.humidity === 'string' ? r.humidity.trim() : '',
          icon: (typeof r.icon === 'string' && r.icon.trim()) ? r.icon.trim() : 'mdi:home-thermometer-outline',
          image: typeof r.image === 'string' ? r.image.trim() : '',
          temperature_thresholds: safeThresholds(r.temperature_thresholds, 4, defaults),
          humidity_thresholds: safeThresholds(r.humidity_thresholds, 3, humidityDefaults)
        };
      });

      const hoursRaw = Number(cfg.history_hours);
      const hours = Number.isFinite(hoursRaw) ? Math.min(168, Math.max(1, Math.round(hoursRaw))) : 24;
      const refreshRaw = Number(cfg.history_refresh);
      const refresh = Number.isFinite(refreshRaw) ? Math.max(30, Math.round(refreshRaw)) : 60;
      const imageStyle = ['avatar', 'card', 'banner'].includes(cfg.image_style) ? cfg.image_style : 'avatar';

      this._config = {
        ...cfg,
        title: (typeof cfg.title === 'string' && cfg.title.trim()) ? cfg.title.trim() : 'Raumklima',
        header_image: typeof cfg.header_image === 'string' ? cfg.header_image.trim() : '',
        image_style: imageStyle,
        rooms,
        temperature_thresholds: defaults,
        humidity_thresholds: humidityDefaults,
        history_hours: hours,
        history_refresh: refresh,
        show_history: cfg.show_history !== false
      };

      this._selected = rooms.findIndex(room => room.name === cfg.default_room);
      if (this._selected < 0) this._selected = 0;

      this._requestSerial++;
      this._cache.clear();
      this._history = null;
      this._pendingKey = null;
      this._historyState = 'idle';
      this._pinned = false;

      this._applyColors();
      this._build();
      this._startTimer();

      if (this._hass) {
        this._updateStates();
        this._loadHistory();
      }
    }

    set hass(hass) {
      this._hass = hass;
      if (this._config) {
        this._updateStates();
        if (this._historyState === 'idle') this._loadHistory();
      }
    }

    get hass() { return this._hass; }

    connectedCallback() {
      this._active = true;
      if (this._config) {
        this._observe();
        this._startTimer();
        this._loadHistory();
      }
    }

    disconnectedCallback() {
      this._active = false;
      clearInterval(this._timer);
      this._resize?.disconnect();
      this._requestSerial++;
      this._pendingKey = null;
    }

    getCardSize() {
      const count = this._config?.rooms.length || 1;
      return Math.ceil((count * 64 + (this._config?.show_history ? 470 : 150)) / 50);
    }

    getGridOptions() {
      return { columns: 'full', min_columns: 12 };
    }

    _applyColors() {
      [...TEMP_KEYS, ...HUM_KEYS].forEach(key => this.style.removeProperty(`--rk-${key}`));
      for (const [configKey, keys] of [['temperature_colors', TEMP_KEYS], ['humidity_colors', HUM_KEYS]]) {
        keys.forEach(key => {
          const value = this._config[configKey]?.[key];
          if (typeof value === 'string' && CSSSupportsColor(value)) this.style.setProperty(`--rk-${key}`, value);
        });
      }
    }

    _renderRoomMedia(room) {
      const style = this._config.image_style;
      if (room.image && (style === 'avatar' || style === 'card')) {
        return `<span class="room-media ${style}"><img src="${esc(room.image)}" alt="${esc(room.name)}" loading="lazy" data-fallback-icon="${esc(room.icon)}"></span>`;
      }
      return `<ha-icon icon="${esc(room.icon)}"></ha-icon>`;
    }

    _build() {
      const rooms = this._config.rooms;
      const isBanner = this._config.image_style === 'banner';
      const headerMedia = this._config.header_image
        ? `<img src="${esc(this._config.header_image)}" alt="${esc(this._config.title)}" loading="lazy" data-fallback-icon="mdi:home-thermometer-outline">`
        : `<ha-icon icon="mdi:home-thermometer-outline"></ha-icon>`;

      if (!rooms.length) {
        this.shadowRoot.innerHTML = `<style>${CARD_CSS}</style><ha-card><div class="content"><header class="header"><div class="home-icon">${headerMedia}</div><div><h2>${esc(this._config.title)}</h2><div class="subtitle">Noch keine Räume konfiguriert</div></div></header><div class="empty-state"><ha-icon icon="mdi:home-plus-outline"></ha-icon>Öffne den Karten-Editor, um Räume, Sensoren und Raumbilder hinzuzufügen.</div></div></ha-card>`;
        this._rowElements = [];
        this._historyArea = null;
        return;
      }

      const showHistory = this._config.show_history;
      this.shadowRoot.innerHTML = `<style>${CARD_CSS}</style><ha-card><div class="content"><header class="header"><div class="home-icon">${headerMedia}</div><div><h2>${esc(this._config.title)}</h2><div class="subtitle">${rooms.length} ${rooms.length === 1 ? 'Raum' : 'Räume'} · Temperatur &amp; Feuchte</div></div></header><div class="layout${showHistory ? ' has-history' : ''}"><div class="rooms-panel"><div class="columns" aria-hidden="true"><span>Raum</span><span>Temperatur</span><span>Feuchte</span></div><div class="room-list">${rooms.map((room, index) => `<div class="room-row${isBanner && room.image ? ' style-banner' : ''}" data-room="${index}">${isBanner && room.image ? `<img class="room-bg" src="${esc(room.image)}" alt="" loading="lazy">` : ''}<div class="room-name">${this._renderRoomMedia(room)}<span>${esc(room.name)}</span></div><button type="button" class="metric temp" data-metric="temperature"${room.temperature ? '' : ' disabled'}><span class="value">—</span><span class="unit">°C</span></button><button type="button" class="metric humidity" data-metric="humidity"${room.humidity ? '' : ' disabled'}><span class="humidity-value"><span class="value">—</span><span class="unit">${room.humidity ? '%' : ''}</span></span><span class="humidity-label"${room.humidity ? '' : ' hidden'}><span class="dot"></span><span class="status">Nicht verfügbar</span></span></button></div>`).join('')}</div><button type="button" class="warmest"><img class="warmest-thumb" alt=""><ha-icon class="warmest-icon" icon="mdi:thermometer-high"></ha-icon><span class="warmest-label">Wärmster Raum<strong>—</strong></span><span class="warmest-value"><span class="value">—</span><span class="unit">°C</span></span></button></div><section class="history${showHistory ? '' : ' history-off'}" aria-label="Verlauf von Temperatur und Luftfeuchtigkeit"><div class="history-header"><div class="history-title"><img class="history-thumb" alt=""><span>Verlauf</span><span class="period">${esc(this._config.history_hours)} Std.</span></div><select class="room-select" aria-label="Raum für Verläufe auswählen">${rooms.map((room, index) => `<option value="${index}">${esc(room.name)}</option>`).join('')}</select></div><svg class="chart" data-series="temperature" role="img"></svg><svg class="chart" data-series="humidity" role="img"></svg><div class="history-status" role="status" aria-live="polite"><span class="history-note">Verlauf wird geladen …</span><button type="button" class="retry" hidden>Erneut laden</button></div><div class="tooltip" role="tooltip" hidden><div class="tooltip-time"></div><div class="tooltip-line" data-tooltip-row="temperature"><span><span class="tooltip-swatch"></span>Temperatur</span><strong data-tooltip-value="temperature"></strong></div><div class="tooltip-line" data-tooltip-row="humidity"><span><span class="tooltip-swatch hum"></span>Feuchte</span><strong data-tooltip-value="humidity"></strong></div></div></section></div></div></ha-card>`;

      // Image load error fallbacks -> switch cleanly to MDI icon
      this.shadowRoot.querySelectorAll('img[data-fallback-icon]').forEach(img => {
        img.addEventListener('error', () => {
          const icon = document.createElement('ha-icon');
          icon.setAttribute('icon', img.dataset.fallbackIcon || 'mdi:home-thermometer-outline');
          const parent = img.parentElement;
          if (parent && parent.classList.contains('room-media')) {
            parent.classList.add('fallback-only');
            parent.replaceChildren(icon);
          } else {
            img.replaceWith(icon);
          }
        }, { once: true });
      });

      this.shadowRoot.querySelectorAll('img.room-bg').forEach(img => {
        img.addEventListener('error', () => img.remove(), { once: true });
      });

      this._rowElements = [...this.shadowRoot.querySelectorAll('.room-row')];
      this._rowElements.forEach((row, index) => {
        row.querySelectorAll('[data-metric]').forEach(button => {
          button.addEventListener('click', () => {
            const entityId = rooms[index][button.dataset.metric];
            if (entityId) this._moreInfo(entityId);
          });
        });
      });

      this._select = this.shadowRoot.querySelector('.room-select');
      this._select.value = String(this._selected);
      this._select.addEventListener('change', () => {
        this._selected = Number(this._select.value);
        this._pinned = false;
        this._history = null;
        this._historyState = 'idle';
        this._updateHistoryHeaderThumb();
        this._loadHistory();
      });

      this._warmestButton = this.shadowRoot.querySelector('.warmest');
      this._warmestButton.addEventListener('click', () => this._moreInfo(this._config.warmest_entity || this._warmestEntity));
      this.shadowRoot.querySelector('.retry').addEventListener('click', () => this._loadHistory(true));
      this._tooltip = this.shadowRoot.querySelector('.tooltip');
      this._historyArea = this.shadowRoot.querySelector('.history');

      this._updateHistoryHeaderThumb();
      this._observe();
      this._drawCharts();
    }

    _updateHistoryHeaderThumb() {
      const thumb = this.shadowRoot.querySelector('.history-thumb');
      if (!thumb) return;
      const room = this._config.rooms[this._selected];
      if (room?.image) {
        thumb.src = room.image;
        thumb.alt = room.name;
        thumb.style.display = 'block';
        thumb.onerror = () => { thumb.style.display = 'none'; };
      } else {
        thumb.style.display = 'none';
      }
    }

    _observe() {
      this._resize?.disconnect();
      if (this._active && this._historyArea && this._config.show_history) this._resize?.observe(this._historyArea);
    }

    _startTimer() {
      clearInterval(this._timer);
      if (this._active && this._config.show_history && this._config.rooms.length) {
        this._timer = setInterval(() => this._loadHistory(), this._config.history_refresh * 1000);
      }
    }

    _moreInfo(entityId) {
      if (entityId) this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId }, bubbles: true, composed: true }));
    }

    _updateStates() {
      if (!this._hass || !this._config?.rooms.length) return;
      this.toggleAttribute('data-dark', this._hass.themes?.darkMode ?? window.matchMedia('(prefers-color-scheme: dark)').matches);
      const states = this._hass.states || {};
      let warmest = null;

      this._config.rooms.forEach((room, index) => {
        const row = this._rowElements[index];
        if (!row) return;

        const t = room.temperature ? number(states[room.temperature]?.state) : null;
        const h = room.humidity ? number(states[room.humidity]?.state) : null;

        const temp = row.querySelector('.temp');
        const tempColor = t === null ? 'var(--rk-muted)' : `var(--rk-${TEMP_KEYS[band(t, room.temperature_thresholds)]})`;
        temp.style.color = tempColor;
        temp.querySelector('.value').textContent = t === null ? '—' : fmt.format(t);
        temp.setAttribute('aria-label', `${room.name}, Temperatur ${t === null ? 'nicht verfügbar' : fmt.format(t) + ' Grad Celsius'}`);

        const hum = row.querySelector('.humidity');
        if (!room.humidity) {
          hum.querySelector('.humidity-value').style.color = 'var(--rk-muted)';
          hum.querySelector('.value').textContent = '—';
        } else {
          const humidityBand = h === null ? -1 : band(h, room.humidity_thresholds);
          const humidityColor = humidityBand < 0 ? 'var(--rk-muted)' : `var(--rk-${HUM_KEYS[humidityBand]})`;
          hum.style.setProperty('--state-color', humidityColor);
          hum.querySelector('.humidity-value').style.color = humidityColor;
          hum.querySelector('.value').textContent = h === null ? '—' : fmt.format(h);
          hum.querySelector('.status').textContent = h === null ? 'Nicht verfügbar' : HUM_LABELS[humidityBand];
          hum.setAttribute('aria-label', `${room.name}, Luftfeuchtigkeit ${h === null ? 'nicht verfügbar' : fmt.format(h) + ' Prozent, ' + HUM_LABELS[humidityBand]}`);
        }

        if (t !== null && (!warmest || t > warmest.t)) warmest = { room, t, color: tempColor };
      });

      this._warmestEntity = warmest?.room.temperature;
      this._warmestButton.disabled = !this._config.warmest_entity && !this._warmestEntity;
      this._warmestButton.querySelector('strong').textContent = warmest ? warmest.room.name : 'Nicht verfügbar';
      this._warmestButton.querySelector('.value').textContent = warmest ? fmt.format(warmest.t) : '—';
      this._warmestButton.querySelector('.warmest-value').style.color = warmest ? warmest.color : 'var(--rk-muted)';

      const wThumb = this._warmestButton.querySelector('.warmest-thumb');
      const wIcon = this._warmestButton.querySelector('.warmest-icon');
      if (warmest?.room.image) {
        wThumb.src = warmest.room.image;
        wThumb.alt = warmest.room.name;
        wThumb.style.display = 'block';
        wIcon.style.display = 'none';
        wThumb.onerror = () => { wThumb.style.display = 'none'; wIcon.style.display = ''; };
      } else {
        wThumb.style.display = 'none';
        wIcon.style.display = '';
      }
    }

    async _loadHistory(force = false) {
      if (!this._active || !this._hass || !this._config.show_history || !this._config.rooms.length || typeof this._hass.callApi !== 'function') return;
      const room = this._config.rooms[this._selected];
      const ids = [...new Set([room?.temperature, room?.humidity].filter(Boolean))];
      if (!ids.length) {
        this._history = null;
        this._historyState = 'ready';
        this._drawCharts();
        return;
      }

      const key = `${ids.join(',')}|${this._config.history_hours}`;
      const cached = this._cache.get(key);
      if (!force && this._pendingKey === key) return;
      if (!force && cached && Date.now() - cached.fetched < this._config.history_refresh * 1000) {
        this._requestSerial++;
        this._pendingKey = null;
        this._history = cached;
        this._historyState = 'ready';
        this._drawCharts();
        return;
      }

      const serial = ++this._requestSerial;
      this._pendingKey = key;
      this._history = cached || null;
      this._historyState = 'loading';
      this._drawCharts();

      const end = Date.now();
      const start = end - this._config.history_hours * 3600000;
      const query = new URLSearchParams({
        filter_entity_id: ids.join(','),
        end_time: new Date(end).toISOString(),
        minimal_response: '',
        no_attributes: ''
      });

      try {
        const raw = await this._hass.callApi('GET', `history/period/${encodeURIComponent(new Date(start).toISOString())}?${query}`);
        const entry = { start, end, fetched: Date.now(), data: normalizeHistory(raw, ids, start, end) };
        if (serial !== this._requestSerial || !this._active) return;
        this._cache.set(key, entry);
        this._history = entry;
        this._historyState = 'ready';
      } catch (_) {
        if (serial !== this._requestSerial || !this._active) return;
        this._historyState = 'error';
      } finally {
        if (serial === this._requestSerial) {
          this._pendingKey = null;
          this._drawCharts();
        }
      }
    }

    _drawCharts() {
      if (!this._config || !this._historyArea || !this._config.show_history || !this._config.rooms.length) return;
      this._clearHover();
      this._models = [];

      const room = this._config.rooms[this._selected];
      const width = this._historyArea.getBoundingClientRect().width;
      if (width < 120) return;

      const height = 163, left = 57, right = 12, top = 32, bottom = height - 42;
      const end = this._history?.end || Date.now();
      const start = this._history?.start || end - this._config.history_hours * 3600000;
      const x = time => left + 4 + (time - start) / (end - start) * (width - right - left - 8);

      for (const [key, title, unit] of [['temperature', 'Temperatur', '°C'], ['humidity', 'Luftfeuchte', '%']]) {
        const svg = this.shadowRoot.querySelector(`[data-series="${key}"]`);
        const tooltipRow = this._tooltip.querySelector(`[data-tooltip-row="${key}"]`);
        const hasEntity = Boolean(room[key]);

        svg.hidden = !hasEntity;
        if (tooltipRow) tooltipRow.hidden = !hasEntity;
        if (!hasEntity) continue;

        svg.replaceChildren();
        svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

        const points = this._history?.data[room[key]] || [];
        const values = points.filter(p => p.v !== null).map(p => p.v);
        const timeZone = this._hass?.config?.time_zone;
        let timeFormatter;
        try {
          timeFormatter = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', ...(timeZone ? { timeZone } : {}) });
        } catch (_) {
          timeFormatter = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit' });
        }

        const extrema = values.reduce((acc, value) => [Math.min(acc[0], value), Math.max(acc[1], value)], [Infinity, -Infinity]);
        svg.append(svgNode('title', {}, `${room.name}: ${title} (${unit})`));
        svg.append(svgNode('text', { class: 'axis-title', x: left, y: 15 }, `${title} (${unit})`));
        svg.append(svgNode('rect', { x: left, y: top, width: width - left - right, height: bottom - top, fill: 'none', stroke: 'var(--rk-border)' }));

        const ticks = width < 360 ? 4 : 5;
        for (let i = 0; i < ticks; i++) {
          const fraction = i / (ticks - 1);
          const t = start + fraction * (end - start);
          const label = this._config.history_hours > 48 ? this._date(t, false) : timeFormatter.format(t);
          svg.append(svgNode('text', { x: x(t), y: bottom + 17, 'text-anchor': i === 0 ? 'start' : i === ticks - 1 ? 'end' : 'middle' }, label));
        }
        svg.append(svgNode('text', { class: 'axis-title', x: left + (width - left - right) / 2, y: height - 3, 'text-anchor': 'middle' }, this._config.history_hours > 48 ? `Zeit (letzte ${this._config.history_hours} h)` : 'Uhrzeit'));

        if (!values.length) {
          const message = this._historyState === 'loading' || this._historyState === 'idle'
            ? 'Verlauf wird geladen …'
            : this._historyState === 'error' ? 'Verlauf nicht verfügbar' : 'Keine Verlaufsdaten';
          svg.append(svgNode('text', { class: 'empty', x: (left + width - right) / 2, y: (top + bottom) / 2 + 4, 'text-anchor': 'middle' }, message));
          continue;
        }

        const [min, max] = extrema;
        const padding = Math.max((max - min) * 0.15, key === 'temperature' ? 0.2 : 1);
        const lower = min - padding;
        const upper = max + padding;
        const y = value => bottom - 4 - (value - lower) / (upper - lower) * (bottom - top - 8);

        for (let i = 0; i < 3; i++) {
          const value = lower + i / 2 * (upper - lower);
          const position = y(value);
          svg.append(svgNode('line', { class: 'grid-line', x1: left, x2: width - right, y1: position, y2: position }));
          svg.append(svgNode('text', { x: left - 7, y: position + 4, 'text-anchor': 'end' }, fmt.format(value)));
        }

        let path = '';
        let previous = null;
        thin(points, Math.max(500, Math.round(width * 4))).forEach(point => {
          if (previous !== null) path += `H${x(point.t).toFixed(2)}`;
          if (point.v !== null) path += previous === null ? `M${x(point.t).toFixed(2)},${y(point.v).toFixed(2)}` : `V${y(point.v).toFixed(2)}`;
          previous = point.v;
        });

        const color = `var(--rk-line-${key})`;
        svg.append(svgNode('path', { class: 'trace', d: path, stroke: color, ...(key === 'humidity' ? { 'stroke-dasharray': '5 4' } : {}) }));

        const guide = svgNode('line', { class: 'guide', y1: top, y2: bottom, visibility: 'hidden' });
        const marker = svgNode('circle', { class: 'marker', r: 4, fill: color, visibility: 'hidden' });
        svg.append(guide, marker);
        this._models.push({ key, unit, points, x, y, guide, marker });

        const hit = svgNode('rect', { x: left, y: top, width: width - left - right, height: bottom - top, fill: 'transparent' });
        const show = event => {
          const bounds = svg.getBoundingClientRect();
          const t = start + Math.max(0, Math.min(1, (event.clientX - bounds.left - left - 4) / (width - right - left - 8))) * (end - start);
          this._showHover(t, event);
        };
        hit.addEventListener('pointermove', event => { if (!this._pinned) show(event); });
        hit.addEventListener('pointerleave', () => { if (!this._pinned) this._clearHover(); });
        hit.addEventListener('pointerdown', event => { this._pinned = !this._pinned; show(event); });
        svg.append(hit);
      }

      const hasData = this._models.length > 0;
      this.shadowRoot.querySelector('.history-note').textContent =
        this._historyState === 'error'
          ? (hasData ? 'Aktualisierung fehlgeschlagen · letzter geladener Verlauf' : 'Verlauf konnte nicht geladen werden.')
          : this._historyState === 'loading'
            ? 'Verlauf wird aktualisiert …'
            : !hasData
              ? 'Keine gespeicherten Messwerte im gewählten Zeitraum.'
              : 'Raum oben auswählbar · Messwerte werden automatisch aktualisiert';
      this.shadowRoot.querySelector('.retry').hidden = this._historyState !== 'error';
    }

    _date(time, withTime = true) {
      const options = { day: '2-digit', month: '2-digit', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) };
      try {
        return new Intl.DateTimeFormat('de-DE', { ...options, ...(this._hass?.config?.time_zone ? { timeZone: this._hass.config.time_zone } : {}) }).format(time);
      } catch (_) {
        return new Intl.DateTimeFormat('de-DE', options).format(time);
      }
    }

    _clearHover() {
      if (this._tooltip) this._tooltip.hidden = true;
      this._models.forEach(model => {
        model.guide.setAttribute('visibility', 'hidden');
        model.marker.setAttribute('visibility', 'hidden');
      });
    }

    _showHover(time, event) {
      this._models.forEach(model => {
        const value = valueAt(model.points, time);
        const px = model.x(time);
        model.guide.setAttribute('x1', px);
        model.guide.setAttribute('x2', px);
        model.guide.setAttribute('visibility', 'visible');
        model.marker.setAttribute('visibility', value === null ? 'hidden' : 'visible');
        if (value !== null) {
          model.marker.setAttribute('cx', px);
          model.marker.setAttribute('cy', model.y(value));
        }
      });

      const room = this._config.rooms[this._selected];
      for (const [key, unit] of [['temperature', '°C'], ['humidity', '%']]) {
        const value = valueAt(this._history?.data[room[key]] || [], time);
        const el = this._tooltip.querySelector(`[data-tooltip-value="${key}"]`);
        if (el) el.textContent = value === null ? '—' : `${fmt.format(value)} ${unit}`;
      }

      this._tooltip.querySelector('.tooltip-time').textContent = this._date(time);
      this._tooltip.hidden = false;
      const bounds = this._historyArea.getBoundingClientRect();
      const left = Math.max(0, Math.min(bounds.width - this._tooltip.offsetWidth, event.clientX - bounds.left - this._tooltip.offsetWidth / 2));
      const top = Math.max(48, Math.min(bounds.height - this._tooltip.offsetHeight, event.clientY - bounds.top - this._tooltip.offsetHeight - 12));
      this._tooltip.style.left = `${left}px`;
      this._tooltip.style.top = `${top}px`;
    }
  }

  /* =========================================================================
   * VISUELLER UI-EDITOR: <raumklima-card-editor>
   * ========================================================================= */
  class RaumklimaCardEditor extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._config = { rooms: [] };
      this._rendered = false;
      this._roomCount = -1;
    }

    set hass(hass) {
      this._hass = hass;
      if (!this._rendered) {
        this._render();
      } else {
        this.shadowRoot.querySelectorAll('ha-selector').forEach(el => { el.hass = hass; });
      }
    }

    setConfig(config) {
      const incoming = JSON.parse(JSON.stringify(config || {}));
      if (!Array.isArray(incoming.rooms)) incoming.rooms = [];
      const structureChanged = incoming.rooms.length !== this._roomCount;
      this._config = incoming;
      if (!this._rendered || structureChanged) {
        this._render();
      } else {
        this._syncValues();
      }
    }

    connectedCallback() {
      if (typeof window.loadCardHelpers === 'function') {
        window.loadCardHelpers().catch(() => {});
      }
    }

    _emit(newConfig) {
      this._config = newConfig;
      this.dispatchEvent(new CustomEvent('config-changed', {
        detail: { config: this._config },
        bubbles: true,
        composed: true
      }));
    }

    _updateRoot(key, value) {
      const next = { ...this._config };
      if (value === '' || value === undefined || value === null) delete next[key];
      else next[key] = value;
      this._emit(next);
    }

    _updateRoom(index, key, value) {
      const rooms = (this._config.rooms || []).map((r, i) => {
        if (i !== index) return r;
        const copy = { ...r };
        if (value === '' || value === undefined || value === null) delete copy[key];
        else copy[key] = value;
        return copy;
      });
      this._emit({ ...this._config, rooms });
    }

    _addRoom() {
      const rooms = [...(this._config.rooms || [])];
      rooms.push({
        name: `Raum ${rooms.length + 1}`,
        temperature: '',
        humidity: '',
        icon: 'mdi:home-thermometer-outline',
        image: ''
      });
      this._roomCount = -1;
      this._emit({ ...this._config, rooms });
      this._render();
    }

    _removeRoom(index) {
      const rooms = (this._config.rooms || []).filter((_, i) => i !== index);
      this._roomCount = -1;
      this._emit({ ...this._config, rooms });
      this._render();
    }

    _moveRoom(index, delta) {
      const rooms = [...(this._config.rooms || [])];
      const target = index + delta;
      if (target < 0 || target >= rooms.length) return;
      [rooms[index], rooms[target]] = [rooms[target], rooms[index]];
      this._roomCount = -1;
      this._emit({ ...this._config, rooms });
      this._render();
    }

    _createSelector(selectorConfig, value, label, onChange) {
      const el = document.createElement('ha-selector');
      el.hass = this._hass;
      el.selector = selectorConfig;
      el.value = value ?? '';
      el.label = label;
      el.addEventListener('value-changed', ev => {
        ev.stopPropagation();
        onChange(ev.detail?.value ?? '');
      });
      return el;
    }

    _syncValues() {
      const root = this.shadowRoot;
      const setVal = (sel, val) => {
        const el = root.querySelector(sel);
        if (el && document.activeElement !== el && root.activeElement !== el) el.value = val;
      };
      setVal('[data-root="title"]', this._config.title || 'Raumklima');
      setVal('[data-root="header_image"]', this._config.header_image || '');
      setVal('[data-root="image_style"]', this._config.image_style || 'avatar');
      setVal('[data-root="history_hours"]', this._config.history_hours ?? 24);
      setVal('[data-root="history_refresh"]', this._config.history_refresh ?? 60);

      const showHist = root.querySelector('[data-root="show_history"]');
      if (showHist) showHist.checked = this._config.show_history !== false;

      // Update default_room dropdown options
      const defSelect = root.querySelector('[data-root="default_room"]');
      if (defSelect) {
        const current = this._config.default_room || '';
        defSelect.innerHTML = `<option value="">Erster Raum (Standard)</option>` +
          (this._config.rooms || []).map(r => `<option value="${esc(r.name)}">${esc(r.name || 'Unbenannt')}</option>`).join('');
        defSelect.value = current;
      }

      this._updateHeaderPreview();
    }

    _updateHeaderPreview() {
      const box = this.shadowRoot.querySelector('[data-header-preview]');
      if (!box) return;
      const src = this._config.header_image;
      box.innerHTML = src
        ? `<img src="${esc(src)}" alt="Header">`
        : `<ha-icon icon="mdi:home-thermometer-outline"></ha-icon>`;
    }

    _render() {
      this._rendered = true;
      const rooms = this._config.rooms || [];
      this._roomCount = rooms.length;
      const tempThr = safeThresholds(this._config.temperature_thresholds, 4, DEFAULT_TEMP_THRESHOLDS);
      const humThr = safeThresholds(this._config.humidity_thresholds, 3, DEFAULT_HUM_THRESHOLDS);

      this.shadowRoot.innerHTML = `
        <style>${EDITOR_CSS}</style>
        <div class="editor">
          <!-- ALLGEMEIN -->
          <div class="section">
            <div class="section-title">Allgemeine Einstellungen</div>
            <div class="grid-2">
              <div class="field">
                <label>Kartentitel</label>
                <input type="text" data-root="title" value="${esc(this._config.title || 'Raumklima')}" placeholder="Raumklima">
              </div>
              <div class="field">
                <label>Bild-Darstellung der Räume</label>
                <select data-root="image_style">
                  <option value="avatar"${(this._config.image_style || 'avatar') === 'avatar' ? ' selected' : ''}>Kachel / Avatar (links)</option>
                  <option value="card"${this._config.image_style === 'card' ? ' selected' : ''}>Breites Vorschaubild (16:11)</option>
                  <option value="banner"${this._config.image_style === 'banner' ? ' selected' : ''}>Dezent als Zeilen-Hintergrund</option>
                </select>
              </div>
            </div>

            <div class="field">
              <label>Karten-Header-Bild (optional, ersetzt Haus-Icon)</label>
              <div class="image-row">
                <div class="image-preview-box" data-header-preview></div>
                <input type="text" data-root="header_image" value="${esc(this._config.header_image || '')}" placeholder="/local/bilder/haus.jpg oder URL">
                <input type="file" accept="image/*" class="file-input" data-header-file>
                <button type="button" class="btn secondary" data-header-upload>Bild wählen</button>
                <button type="button" class="icon-btn danger" data-header-clear title="Bild entfernen">✕</button>
              </div>
              <div class="hint">Tipp: Lokale Dateien unter <code>/config/www/...</code> als <code>/local/...</code> angeben oder direkt über „Bild wählen“ kompakt einbetten.</div>
            </div>

            <div class="toggle-row">
              <label for="rk-show-hist">Verlaufsdiagramm anzeigen</label>
              <input id="rk-show-hist" type="checkbox" data-root="show_history"${this._config.show_history !== false ? ' checked' : ''}>
            </div>

            <div class="grid-3">
              <div class="field">
                <label>Standard-Raum im Verlauf</label>
                <select data-root="default_room">
                  <option value="">Erster Raum (Standard)</option>
                  ${rooms.map(r => `<option value="${esc(r.name)}"${this._config.default_room === r.name ? ' selected' : ''}>${esc(r.name || 'Unbenannt')}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label>Verlauf (Stunden, 1–168)</label>
                <input type="number" min="1" max="168" data-root="history_hours" value="${esc(this._config.history_hours ?? 24)}">
              </div>
              <div class="field">
                <label>Aktualisierung (Sek., ≥30)</label>
                <input type="number" min="30" max="3600" data-root="history_refresh" value="${esc(this._config.history_refresh ?? 60)}">
              </div>
            </div>
          </div>

          <!-- RÄUME -->
          <div class="section">
            <div class="section-title">
              <span>Räume, Entitäten &amp; Bilder (${rooms.length})</span>
              <button type="button" class="btn" data-add-room>+ Raum hinzufügen</button>
            </div>
            <div data-rooms-container></div>
          </div>

          <!-- SCHWELLENWERTE -->
          <div class="section">
            <details>
              <summary>Farb-Schwellenwerte anpassen <span>▾</span></summary>
              <div class="field">
                <label>Temperatur-Schwellen (°C): Kalt &lt; T1 &lt; Kühl &lt; T2 &lt; Angenehm &lt; T3 &lt; Warm &lt; T4 &lt; Heiß</label>
                <div class="grid-4">
                  ${tempThr.map((v, i) => `<input type="number" step="0.5" data-temp-thr="${i}" value="${esc(v)}">`).join('')}
                </div>
              </div>
              <div class="field">
                <label>Luftfeuchte-Schwellen (%): Trocken &lt; F1 &lt; Im Bereich &lt; F2 &lt; Erhöht &lt; F3 &lt; Hoch</label>
                <div class="grid-3">
                  ${humThr.map((v, i) => `<input type="number" step="1" data-hum-thr="${i}" value="${esc(v)}">`).join('')}
                </div>
              </div>
            </details>
          </div>
        </div>
      `;

      this._updateHeaderPreview();

      // Bind root controls
      this.shadowRoot.querySelector('[data-root="title"]').addEventListener('input', e => this._updateRoot('title', e.target.value));
      this.shadowRoot.querySelector('[data-root="image_style"]').addEventListener('change', e => this._updateRoot('image_style', e.target.value));
      this.shadowRoot.querySelector('[data-root="default_room"]').addEventListener('change', e => this._updateRoot('default_room', e.target.value));
      this.shadowRoot.querySelector('[data-root="show_history"]').addEventListener('change', e => this._updateRoot('show_history', e.target.checked));
      this.shadowRoot.querySelector('[data-root="history_hours"]').addEventListener('change', e => {
        const v = Number(e.target.value);
        if (Number.isFinite(v)) this._updateRoot('history_hours', Math.min(168, Math.max(1, v)));
      });
      this.shadowRoot.querySelector('[data-root="history_refresh"]').addEventListener('change', e => {
        const v = Number(e.target.value);
        if (Number.isFinite(v)) this._updateRoot('history_refresh', Math.max(30, v));
      });

      const headerInput = this.shadowRoot.querySelector('[data-root="header_image"]');
      const headerFile = this.shadowRoot.querySelector('[data-header-file]');
      headerInput.addEventListener('input', e => {
        this._updateRoot('header_image', e.target.value.trim());
        this._updateHeaderPreview();
      });
      this.shadowRoot.querySelector('[data-header-upload]').addEventListener('click', () => headerFile.click());
      this.shadowRoot.querySelector('[data-header-clear]').addEventListener('click', () => {
        headerInput.value = '';
        this._updateRoot('header_image', '');
        this._updateHeaderPreview();
      });
      headerFile.addEventListener('change', async () => {
        const file = headerFile.files?.[0];
        if (!file) return;
        try {
          const dataUrl = await resizeImageToDataUrl(file, 160, 0.82);
          headerInput.value = dataUrl;
          this._updateRoot('header_image', dataUrl);
          this._updateHeaderPreview();
        } catch (err) {
          console.error(err);
        }
        headerFile.value = '';
      });

      // Thresholds
      const bindThr = (attr, configKey, fallback) => {
        this.shadowRoot.querySelectorAll(`[${attr}]`).forEach(input => {
          input.addEventListener('change', () => {
            const vals = [...this.shadowRoot.querySelectorAll(`[${attr}]`)].map(el => Number(el.value));
            if (vals.every((n, i) => Number.isFinite(n) && (i === 0 || n > vals[i - 1]))) {
              this._updateRoot(configKey, vals);
            } else {
              const cur = safeThresholds(this._config[configKey], fallback.length, fallback);
              this.shadowRoot.querySelectorAll(`[${attr}]`).forEach((el, i) => { el.value = cur[i]; });
            }
          });
        });
      };
      bindThr('data-temp-thr', 'temperature_thresholds', DEFAULT_TEMP_THRESHOLDS);
      bindThr('data-hum-thr', 'humidity_thresholds', DEFAULT_HUM_THRESHOLDS);

      // Add room button
      this.shadowRoot.querySelector('[data-add-room]').addEventListener('click', () => this._addRoom());

      // Build room cards with native HA selectors
      const container = this.shadowRoot.querySelector('[data-rooms-container]');
      rooms.forEach((room, index) => {
        const card = document.createElement('div');
        card.className = 'room-card';
        card.innerHTML = `
          <div class="room-card-header">
            <div class="room-card-title">
              ${room.image ? `<img class="room-card-preview" src="${esc(room.image)}" alt="">` : `<ha-icon icon="${esc(room.icon || 'mdi:home-thermometer-outline')}"></ha-icon>`}
              <span data-room-heading>${esc(room.name || `Raum ${index + 1}`)}</span>
            </div>
            <div class="room-actions">
              <button type="button" class="icon-btn" data-up title="Nach oben"${index === 0 ? ' disabled' : ''}>↑</button>
              <button type="button" class="icon-btn" data-down title="Nach unten"${index === rooms.length - 1 ? ' disabled' : ''}>↓</button>
              <button type="button" class="icon-btn danger" data-del title="Raum löschen">✕</button>
            </div>
          </div>
          <div class="grid-2">
            <div class="field">
              <label>Raumname</label>
              <input type="text" data-field="name" value="${esc(room.name || '')}" placeholder="z. B. Wohnzimmer">
            </div>
            <div class="field" data-slot="icon"></div>
          </div>
          <div class="grid-2">
            <div class="field" data-slot="temperature"></div>
            <div class="field" data-slot="humidity"></div>
          </div>
          <div class="field">
            <label>Raumbild-Zuordnung (optional: /local/... Pfad, URL oder Datei)</label>
            <div class="image-row">
              <input type="text" data-field="image" value="${esc(room.image || '')}" placeholder="/local/raumklima/wohnzimmer.jpg">
              <input type="file" accept="image/*" class="file-input" data-room-file>
              <button type="button" class="btn secondary" data-room-upload>Bild wählen</button>
              <button type="button" class="icon-btn danger" data-room-clear title="Bild entfernen">✕</button>
            </div>
          </div>
        `;

        card.querySelector('[data-up]').addEventListener('click', () => this._moveRoom(index, -1));
        card.querySelector('[data-down]').addEventListener('click', () => this._moveRoom(index, 1));
        card.querySelector('[data-del]').addEventListener('click', () => this._removeRoom(index));

        const nameInput = card.querySelector('[data-field="name"]');
        nameInput.addEventListener('input', e => {
          card.querySelector('[data-room-heading]').textContent = e.target.value || `Raum ${index + 1}`;
          this._updateRoom(index, 'name', e.target.value);
        });

        // Native HA selectors
        card.querySelector('[data-slot="temperature"]').appendChild(
          this._createSelector(
            { entity: { domain: 'sensor' } },
            room.temperature || '',
            'Temperatur-Sensor',
            val => this._updateRoom(index, 'temperature', val)
          )
        );

        card.querySelector('[data-slot="humidity"]').appendChild(
          this._createSelector(
            { entity: { domain: 'sensor' } },
            room.humidity || '',
            'Luftfeuchte-Sensor (optional)',
            val => this._updateRoom(index, 'humidity', val)
          )
        );

        card.querySelector('[data-slot="icon"]').appendChild(
          this._createSelector(
            { icon: {} },
            room.icon || 'mdi:home-thermometer-outline',
            'Icon (Fallback ohne Bild)',
            val => this._updateRoom(index, 'icon', val || 'mdi:home-thermometer-outline')
          )
        );

        // Image assignment controls
        const imgInput = card.querySelector('[data-field="image"]');
        const fileInput = card.querySelector('[data-room-file]');
        const updateThumb = src => {
          const titleBox = card.querySelector('.room-card-title');
          const first = titleBox.firstElementChild;
          if (src) {
            const img = document.createElement('img');
            img.className = 'room-card-preview';
            img.src = src;
            img.alt = '';
            first.replaceWith(img);
          } else {
            const icon = document.createElement('ha-icon');
            icon.setAttribute('icon', room.icon || 'mdi:home-thermometer-outline');
            first.replaceWith(icon);
          }
        };

        imgInput.addEventListener('input', e => {
          const v = e.target.value.trim();
          this._updateRoom(index, 'image', v);
          updateThumb(v);
        });

        card.querySelector('[data-room-upload]').addEventListener('click', () => fileInput.click());
        card.querySelector('[data-room-clear]').addEventListener('click', () => {
          imgInput.value = '';
          this._updateRoom(index, 'image', '');
          updateThumb('');
        });

        fileInput.addEventListener('change', async () => {
          const file = fileInput.files?.[0];
          if (!file) return;
          try {
            const dataUrl = await resizeImageToDataUrl(file, 180, 0.82);
            imgInput.value = dataUrl;
            this._updateRoom(index, 'image', dataUrl);
            updateThumb(dataUrl);
          } catch (err) {
            console.error(err);
          }
          fileInput.value = '';
        });

        container.appendChild(card);
      });
    }
  }

  customElements.define(TYPE, RaumklimaCard);
  if (!customElements.get(EDITOR_TYPE)) {
    customElements.define(EDITOR_TYPE, RaumklimaCardEditor);
  }

  window.customCards = window.customCards || [];
  if (!window.customCards.some(card => card.type === TYPE)) {
    window.customCards.push({
      type: TYPE,
      name: 'Raumklima Card',
      description: 'Temperatur & Luftfeuchte aller Räume mit UI-Editor, Raumbildern und Verlauf.',
      preview: true
    });
  }

  console.info(
    `%c RAUMKLIMA CARD %c ${VERSION} `,
    'color:#fff;background:#167747;padding:3px 6px;border-radius:4px 0 0 4px;font-weight:600',
    'color:#167747;background:#e9f4ee;padding:3px 6px;border-radius:0 4px 4px 0;font-weight:600'
  );
})();
