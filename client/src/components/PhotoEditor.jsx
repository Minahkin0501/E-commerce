import { useCallback, useEffect, useRef, useState } from 'react';
import { Spinner } from './ui.jsx';

// Every product photo is saved at exactly this size (3:4, the shape of the shop's product cards).
export const OUT_W = 1500;
export const OUT_H = 2000;
const BG = '#F3EEE6';
const MAX_ZOOM = 6;

const rad = (deg) => (deg * Math.PI) / 180;
const start = { quarter: 0, tilt: 0, zoom: 1, x: 0, y: 0 };

/** Scale at which the whole rotated photo fits inside a w×h frame. */
function containScale(img, w, h, deg) {
  const c = Math.abs(Math.cos(rad(deg)));
  const s = Math.abs(Math.sin(rad(deg)));
  return Math.min(w / (img.naturalWidth * c + img.naturalHeight * s), h / (img.naturalWidth * s + img.naturalHeight * c));
}

/** Scale at which the rotated photo covers the whole frame, leaving no background. */
function coverScale(img, w, h, deg) {
  const c = Math.abs(Math.cos(rad(deg)));
  const s = Math.abs(Math.sin(rad(deg)));
  return Math.max((w * c + h * s) / img.naturalWidth, (w * s + h * c) / img.naturalHeight);
}

function draw(canvas, img, v) {
  const { width: w, height: h } = canvas;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const scale = containScale(img, w, h, v.quarter * 90) * v.zoom;
  const iw = img.naturalWidth * scale;
  const ih = img.naturalHeight * scale;
  ctx.translate(w / 2 + v.x * w, h / 2 + v.y * h);
  ctx.rotate(rad(v.quarter * 90 + v.tilt));
  ctx.drawImage(img, -iw / 2, -ih / 2, iw, ih);
}

const toBlob = (canvas, quality) => new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));

/**
 * Lets the admin rotate, straighten, zoom and position one photo.
 * onSave receives a finished OUT_W×OUT_H JPEG file.
 */
export default function PhotoEditor({ file, title, remaining = 0, onSave, onSaveAll, onCancel }) {
  const canvas = useRef(null);
  const drag = useRef(null);
  const [img, setImg] = useState(null);
  const [v, setV] = useState(start);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const el = new Image();
    el.onload = () => setImg(el);
    el.onerror = () => setError("This file couldn't be opened as a photo. Please choose a JPG, PNG or WEBP image.");
    el.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (img) draw(canvas.current, img, v);
  }, [img, v]);

  const frame = useCallback(
    (mode) => {
      setV((cur) => {
        const deg = cur.quarter * 90 + cur.tilt;
        const scale = (mode === 'fill' ? coverScale : containScale)(img, OUT_W, OUT_H, deg);
        return { ...cur, zoom: scale / containScale(img, OUT_W, OUT_H, cur.quarter * 90), x: 0, y: 0 };
      });
    },
    [img]
  );

  const turn = (n) => setV((cur) => ({ ...cur, quarter: (cur.quarter + n + 4) % 4, zoom: 1, x: 0, y: 0 }));

  const down = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY };
  };
  const move = (e) => {
    if (!drag.current) return;
    const box = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - drag.current.px) / box.width;
    const dy = (e.clientY - drag.current.py) / box.height;
    drag.current = { px: e.clientX, py: e.clientY };
    setV((cur) => ({ ...cur, x: cur.x + dx, y: cur.y + dy }));
  };
  const up = () => {
    drag.current = null;
  };
  const nudge = (e) => {
    const step = { ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, -0.01], ArrowDown: [0, 0.01] }[e.key];
    if (!step) return;
    e.preventDefault();
    setV((cur) => ({ ...cur, x: cur.x + step[0], y: cur.y + step[1] }));
  };

  const render = async () => {
    const out = document.createElement('canvas');
    out.width = OUT_W;
    out.height = OUT_H;
    draw(out, img, v);
    let blob = await toBlob(out, 0.93);
    if (blob && blob.size > 4 * 1024 * 1024) blob = await toBlob(out, 0.86);
    if (!blob) throw new Error('Could not prepare the photo. Please try again.');
    return new File([blob], `${file.name.replace(/\.[^.]+$/, '') || 'photo'}.jpg`, { type: 'image/jpeg' });
  };

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      await onSave(await render());
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  // how many photo pixels land on each saved pixel: above 1 means the photo is being enlarged
  const enlarged = img ? containScale(img, OUT_W, OUT_H, v.quarter * 90) * v.zoom : 0;

  return (
    <div className="modal-scrim">
      <div className="modal editor" role="dialog" aria-modal="true" aria-labelledby="pe-t">
        <div className="row between">
          <h3 id="pe-t">{title || 'Adjust photo'}</h3>
          {remaining > 0 && <span className="muted small">{remaining} more waiting</span>}
        </div>
        <canvas
          ref={canvas}
          className="editor-canvas"
          width={600}
          height={800}
          tabIndex={0}
          aria-label="Photo preview. Drag, or use the arrow keys, to move the photo."
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onKeyDown={nudge}
        />
        <p className="muted small" style={{ textAlign: 'center' }}>Drag the photo to position it. This frame is how it will look in the shop.</p>

        <div className="row" style={{ justifyContent: 'center' }}>
          <button type="button" className="btn btn-outline btn-sm" disabled={!img} onClick={() => turn(-1)}>⟲ Rotate left</button>
          <button type="button" className="btn btn-outline btn-sm" disabled={!img} onClick={() => turn(1)}>⟳ Rotate right</button>
          <button type="button" className="btn btn-outline btn-sm" disabled={!img} onClick={() => frame('fit')}>Whole photo</button>
          <button type="button" className="btn btn-outline btn-sm" disabled={!img} onClick={() => frame('fill')}>Fill frame</button>
        </div>

        <label className="slider">
          <span>Angle <strong>{v.tilt}°</strong></span>
          <input type="range" min="-45" max="45" step="1" value={v.tilt} disabled={!img} onChange={(e) => setV({ ...v, tilt: Number(e.target.value) })} />
        </label>
        <label className="slider">
          <span>Zoom</span>
          <input type="range" min="0.5" max={MAX_ZOOM} step="0.01" value={v.zoom} disabled={!img} onChange={(e) => setV({ ...v, zoom: Number(e.target.value) })} />
        </label>

        {enlarged > 1.5 && <div className="callout warn small">This photo is small for this zoom level, so it may look soft. Zoom out, or use a larger original.</div>}
        {error && <div className="callout err" role="alert">{error}</div>}

        <div className="row between">
          <button type="button" className="btn btn-outline btn-sm" disabled={!img || busy} onClick={() => setV(start)}>Reset</button>
          <div className="row">
            <button type="button" className="btn btn-outline" disabled={busy} onClick={onCancel}>{remaining > 0 ? 'Skip' : 'Cancel'}</button>
            <button type="button" className="btn btn-primary" disabled={!img || busy} onClick={save}>{busy && <Spinner />}{busy ? 'Uploading…' : 'Use photo'}</button>
          </div>
        </div>
        {remaining > 0 && onSaveAll && (
          <button type="button" className="lnk small" disabled={!img || busy} onClick={onSaveAll}>Add this and the other {remaining} without adjusting</button>
        )}
      </div>
    </div>
  );
}

/** Turns a file into the standard size without asking: whole photo, centred. */
export function autoFit(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      const out = document.createElement('canvas');
      out.width = OUT_W;
      out.height = OUT_H;
      draw(out, img, start);
      URL.revokeObjectURL(url);
      const blob = await toBlob(out, 0.93);
      if (blob) resolve(new File([blob], `${file.name.replace(/\.[^.]+$/, '') || 'photo'}.jpg`, { type: 'image/jpeg' }));
      else reject(new Error(`Could not prepare "${file.name}".`));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`"${file.name}" couldn't be opened as a photo.`));
    };
    img.src = url;
  });
}
