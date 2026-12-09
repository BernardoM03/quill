import { useEffect, useRef, useState } from 'react';

import { MAX_ZOOM, clamp, zoomBy } from './cropMath';
import { centreCrop, renderPortrait, type SquareCrop } from './makePortrait';
import '../DeleteCampaignDialog.css';
import './PortraitCropper.css';

// The on-screen frame in CSS pixels, with the canvas drawn at device pixel density to stay sharp.
const VIEW = 280;
const KEY_STEP = 0.05; // arrow keys move by this share of the frame

// Picks the square of the image that becomes the portrait, starting from the largest centred square.
// Drag moves it, the slider, wheel or pinch zooms, and arrow keys and +/- work from the keyboard.
// onConfirm receives the finished 256x256 portrait.
export function PortraitCropper({ image, onConfirm, onClose }: {
  image: ImageBitmap;
  onConfirm: (portrait: Blob) => Promise<void>;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [crop, setCrop] = useState<SquareCrop>(() => centreCrop(image));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Fingers or the mouse currently on the frame, by pointer id, for dragging and pinching.
  const pointers = useRef(new Map<number, { x: number; y: number }>());

  const full = Math.min(image.width, image.height);
  const zoom = full / crop.size;

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  // Redraw the frame whenever the crop changes.
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const pixels = Math.round(VIEW * (window.devicePixelRatio || 1));
    if (canvas.width !== pixels) {
      canvas.width = pixels;
      canvas.height = pixels;
    }
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, crop.x, crop.y, crop.size, crop.size, 0, 0, pixels, pixels);
  }, [image, crop]);

  // Wheel zooms toward the cursor, attached manually because React's passive wheel listener can't prevent page scrolling.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const box = canvas.getBoundingClientRect();
      const factor = Math.exp(-event.deltaY * 0.0015);
      setCrop(current => zoomBy(image, current, factor, (event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height));
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, [image]);

  function handlePointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }

  function handlePointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    const others = [...pointers.current.entries()].filter(([id]) => id !== event.pointerId).map(([, p]) => p);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const box = event.currentTarget.getBoundingClientRect();

    if (others.length === 1) {
      // Pinch: zoom by how much the distance between the two fingers changed.
      const other = others[0];
      const before = Math.hypot(previous.x - other.x, previous.y - other.y);
      const after = Math.hypot(event.clientX - other.x, event.clientY - other.y);
      if (before > 0) {
        const midX = ((event.clientX + other.x) / 2 - box.left) / box.width;
        const midY = ((event.clientY + other.y) / 2 - box.top) / box.height;
        setCrop(current => zoomBy(image, current, after / before, midX, midY));
      }
      return;
    }
    // Drag: the image follows the pointer, so the crop moves the other way.
    const dx = event.clientX - previous.x;
    const dy = event.clientY - previous.y;
    setCrop(current => clamp(image, { ...current, x: current.x - dx * (current.size / box.width), y: current.y - dy * (current.size / box.height) }));
  }

  function handlePointerUp(event: React.PointerEvent<HTMLCanvasElement>) {
    pointers.current.delete(event.pointerId);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLCanvasElement>) {
    const step = crop.size * KEY_STEP;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step],
    };
    if (moves[event.key]) {
      event.preventDefault();
      const [dx, dy] = moves[event.key];
      setCrop(current => clamp(image, { ...current, x: current.x + dx, y: current.y + dy }));
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      setCrop(current => zoomBy(image, current, 1.15));
    } else if (event.key === '-') {
      event.preventDefault();
      setCrop(current => zoomBy(image, current, 1 / 1.15));
    }
  }

  function handleZoomSlider(event: React.ChangeEvent<HTMLInputElement>) {
    const target = Number(event.target.value);
    setCrop(current => zoomBy(image, current, target / (full / current.size)));
  }

  function handleConfirm() {
    setBusy(true);
    setError(null);
    renderPortrait(image, crop)
      .then(onConfirm)
      .then(() => dialogRef.current?.close())
      .catch(err => {
        const response = (err as { response?: { data?: { error?: string } } }).response;
        setError(response?.data?.error ?? (err instanceof Error ? err.message : 'Could not upload the portrait.'));
        setBusy(false);
      });
  }

  return (
    <dialog ref={dialogRef} className="delete-dialog cropper" onClose={onClose}>
      <h2 className="delete-dialog__title">Frame the portrait</h2>
      <p className="cropper__hint">Drag to move. Zoom with the slider, the mouse wheel or a pinch.</p>
      <canvas
        ref={canvasRef}
        className="cropper__frame"
        style={{ width: VIEW, height: VIEW }}
        tabIndex={0}
        role="img"
        aria-label="Portrait framing. Arrow keys move the image; plus and minus zoom."
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
      />
      <label className="cropper__zoom">
        <span>Zoom</span>
        <input type="range" min={1} max={MAX_ZOOM} step={0.01} value={zoom} onChange={handleZoomSlider} />
      </label>
      {error && <p className="delete-dialog__error">{error}</p>}
      <div className="delete-dialog__actions">
        <button type="button" className="setting-button setting-button--quiet" disabled={busy}
          onClick={() => dialogRef.current?.close()}>
          Cancel
        </button>
        <button type="button" className="setting-button" disabled={busy} onClick={handleConfirm}>
          {busy ? 'Uploading…' : 'Use Portrait'}
        </button>
      </div>
    </dialog>
  );
}
