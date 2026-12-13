import React, {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useRef,
} from "react";
import { FiX, FiDownload } from "react-icons/fi";
import { Columns, Eye } from "lucide-react";
import { useEditorStore } from "../store/editorStore";
import { getImageFilter } from "./canvasUtils";
import BottomToolbar from "../panels/BottomToolbar";
import "./Canvas.css";

const clampZoom = (value: any) => Math.min(Math.max(Number(value), 0.05), 5);
const clampFitZoom = (value: any) => Math.min(Math.max(Number(value), 0.05), 5);
const WHEEL_ZOOM_SENSITIVITY = 0.0024;
const WHEEL_COMMIT_DELAY = 90;
const getCanvasTransform = (nextPosition: any, nextZoom: any) =>
  `translate(calc(-50% + ${nextPosition.x}px), calc(-50% + ${nextPosition.y}px)) scale(${nextZoom})`;

const getCanvasPadding = () => {
  if (window.innerWidth <= 620) {
    // Large top/bottom padding to clear the toolbars and keep image in the safe zone
    return { top: 64, right: 16, bottom: 80, left: 16 };
  }
  return { top: 48, right: 48, bottom: 48, left: 48 };
};

const clampCanvasPosition = (position: any, zoom: any, imageSize: any, bounds: any) => {
  if (!imageSize.width || !imageSize.height || !bounds.width || !bounds.height) {
    return position;
  }

  const scaledWidth = imageSize.width * zoom;
  const scaledHeight = imageSize.height * zoom;
  const maxX = Math.max(bounds.width, scaledWidth) * 1.5;
  const maxY = Math.max(bounds.height, scaledHeight) * 1.5;

  return {
    x: Math.min(Math.max(position.x, -maxX), maxX),
    y: Math.min(Math.max(position.y, -maxY), maxY),
  };
};

const AdvancedSVGFilter = ({ adjustments }: any) => {
  const w = (adjustments.warmth ?? 0) / 100;
  const t = (adjustments.tint ?? 0) / 100;
  
  const rScale = 1 + w * 0.2 + t * 0.1;
  const gScale = 1 - t * 0.2;
  const bScale = 1 - w * 0.2 + t * 0.1;

  const shadowsVal = adjustments.shadows ?? 0;
  const exponent = Math.max(0.1, 1 - (shadowsVal / 150)); 

  const highlightsVal = adjustments.highlights ?? 0;
  let hIntercept = highlightsVal > 0 ? (highlightsVal / 100) * -0.2 : 0; 
  let hSlope = highlightsVal > 0 ? 1 : 1 + ((highlightsVal / 100) * 0.5);

  const whitesVal = adjustments.whites ?? 0;
  hSlope += (whitesVal / 100) * 0.5;

  const blacksVal = adjustments.blacks ?? 0;
  hIntercept += (blacksVal / 100) * 0.2;

  const fadeVal = adjustments.fade ?? 0;
  hIntercept += (fadeVal / 100) * 0.3;
  hSlope *= (1 - (fadeVal / 100) * 0.2);

  const sharpnessVal = adjustments.sharpness ?? 0;
  const s = sharpnessVal / 100;
  const center = 1 + (4 * s);
  const edge = -s;
  const convolveValues = `
    0 ${edge} 0
    ${edge} ${center} ${edge}
    0 ${edge} 0
  `;

  const grainVal = adjustments.grain ?? 0;

  return (
    <svg style={{ position: 'absolute', width: 0, height: 0 }} aria-hidden="true">
      <filter id="advanced-adjustments" colorInterpolationFilters="sRGB">
        <feColorMatrix 
          in="SourceGraphic"
          type="matrix" 
          values={`
            ${rScale} 0 0 0 0
            0 ${gScale} 0 0 0
            0 0 ${bScale} 0 0
            0 0 0 1 0
          `} 
          result="color"
        />
        <feComponentTransfer in="color" result="gamma">
          <feFuncR type="gamma" exponent={exponent} />
          <feFuncG type="gamma" exponent={exponent} />
          <feFuncB type="gamma" exponent={exponent} />
        </feComponentTransfer>
        <feComponentTransfer in="gamma" result="linear">
          <feFuncR type="linear" slope={hSlope} intercept={hIntercept} />
          <feFuncG type="linear" slope={hSlope} intercept={hIntercept} />
          <feFuncB type="linear" slope={hSlope} intercept={hIntercept} />
        </feComponentTransfer>
        
        {sharpnessVal > 0 ? (
          <feConvolveMatrix in="linear" result="convolve" order="3 3" kernelMatrix={convolveValues} preserveAlpha="true" />
        ) : (
          <feBlend in="linear" in2="linear" result="convolve" />
        )}

        {grainVal > 0 ? (
          <>
            <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" result="noise" />
            <feColorMatrix type="matrix" values={`
              0 0 0 0 0
              0 0 0 0 0
              0 0 0 0 0
              0 0 0 ${grainVal / 200} 0
            `} in="noise" result="coloredNoise" />
            <feBlend mode="overlay" in="coloredNoise" in2="convolve" />
          </>
        ) : (
          <feBlend mode="normal" in="convolve" in2="convolve" />
        )}
      </filter>
    </svg>
  );
};

const CanvasViewport = forwardRef<any, any>(function CanvasViewport({
  image,
  zoom,
  position,
  setPosition,
  setViewport,
  imageFilter,
  adjustments = {},
  selectedTool,
  brushSize,
  fillMode,
  maskCanvasRef,
}, ref) {
  const canvasRef = useRef<any>(null);
  const layerWrapperRef = useRef<any>(null);
  const imageRef = useRef<any>(null);
  const vignetteRef = useRef<any>(null);
  const isDraggingDivider = useRef(false);
  const imageSizeRef = useRef({ width: 0, height: 0 });
  const dragStart = useRef({ x: 0, y: 0 });
  const livePosition = useRef(position);
  const liveZoom = useRef(zoom);
  const animationFrame = useRef<any>(null);
  const viewportCommitTimer = useRef<any>(null);
  const hasFitImage = useRef(false);
  const pinchRef = useRef<{ active: boolean; startDist: number; startZoom: number; center: { x: number; y: number }; startPos: { x: number; y: number }; lastCenter?: { x: number; y: number } }>({ active: false, startDist: 0, startZoom: 1, center: { x: 0, y: 0 }, startPos: { x: 0, y: 0 } });

  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const compareMode = useEditorStore((state) => state.compareMode);
  const comparePosition = useEditorStore((state) => state.comparePosition);
  const setComparePosition = useEditorStore((state) => state.setComparePosition);
  const previousImageSrc = useEditorStore((state) => state.previousImageSrc);
  const isHoldingCompare = useEditorStore((state) => state.isHoldingCompare);
  const setIsHoldingCompare = useEditorStore((state) => state.setIsHoldingCompare);
  const storeHistory = useEditorStore((state) => state.history);
  const baselineBeforeSrc = previousImageSrc || (storeHistory?.length > 1 ? storeHistory[0]?.image?.src : null);
  const maskColor = useEditorStore((state) => state.maskColor || '#ec4899');
  const maskOpacity = useEditorStore((state) => state.maskOpacity ?? 0.6);
  const maskPointMode = useEditorStore((state) => state.maskPointMode);
  const isMaskTool = selectedTool === 'fill' || selectedTool === 'subject-mask';

  const applyTransform = useCallback((nextPosition = livePosition.current, nextZoom = liveZoom.current) => {
    if (!layerWrapperRef.current) return;
    const transformStr = getCanvasTransform(nextPosition, nextZoom);
    layerWrapperRef.current.style.transform = transformStr;
  }, []);

  useEffect(() => {
    livePosition.current = position;
    liveZoom.current = zoom;
    applyTransform(position, zoom);
  }, [applyTransform, position, zoom]);

  useEffect(() => {
    return () => {
      if (animationFrame.current) {
        cancelAnimationFrame(animationFrame.current);
      }
      if (viewportCommitTimer.current) {
        clearTimeout(viewportCommitTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: any) => {
      if (e.key === '\\' && !e.repeat) {
        const target = e.target;
        const isText = target instanceof HTMLElement && (
          target.isContentEditable ||
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT'
        );
        if (!isText && baselineBeforeSrc) {
          setIsHoldingCompare(true);
        }
      }
    };

    const handleKeyUp = (e: any) => {
      if (e.key === '\\') {
        setIsHoldingCompare(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [baselineBeforeSrc, setIsHoldingCompare]);

  const fitImageToCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const size = imageSizeRef.current;

    if (!canvas || !size.width || !size.height) return false;

    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return false;

    const padding = getCanvasPadding();
    const availableWidth = Math.max(1, bounds.width - padding.left - padding.right);
    const availableHeight = Math.max(1, bounds.height - padding.top - padding.bottom);

    const fitZoom = window.innerWidth <= 620 
      ? 0.16 
      : clampFitZoom(Math.min(
          availableWidth / size.width,
          availableHeight / size.height
        ));

    const nextZoom = Number.isFinite(fitZoom) ? fitZoom : 1;
    
    let nextPosition = {
      x: (padding.left - padding.right) / 2,
      y: (padding.top - padding.bottom) / 2,
    };

    if (window.innerWidth <= 620) {
      nextPosition.y = padding.top - (bounds.height / 2) + ((size.height * nextZoom) / 2);
    }

    liveZoom.current = nextZoom;
    livePosition.current = nextPosition;

    setViewport({
      zoom: nextZoom,
      position: nextPosition,
    });

    requestAnimationFrame(() => {
      applyTransform(nextPosition, nextZoom);
    });

    return true;
  }, [setViewport, applyTransform]);

  useEffect(() => {
    hasFitImage.current = false;
  }, [image?.src]);

  const handleImageLoad = (event: any) => {
    imageSizeRef.current = {
      width: event.currentTarget.naturalWidth || event.currentTarget.width,
      height: event.currentTarget.naturalHeight || event.currentTarget.height,
    };

    setImageSize(imageSizeRef.current);

    if (!hasFitImage.current) {
      fitImageToCanvas();
      hasFitImage.current = true;
    }
  };

  const handleWheel = useCallback((e: any) => {
    e.preventDefault();
    e.stopPropagation();
    if (!image) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const bounds = canvas.getBoundingClientRect();
    const pointer = {
      x: e.clientX - bounds.left - bounds.width / 2,
      y: e.clientY - bounds.top - bounds.height / 2,
    };
    const normalizedDelta = Math.max(-120, Math.min(120, e.deltaY));
    const currentZoom = liveZoom.current;
    const currentPosition = livePosition.current;
    const nextZoom = clampZoom(currentZoom * Math.exp(-normalizedDelta * WHEEL_ZOOM_SENSITIVITY));
    const zoomRatio = nextZoom / currentZoom;
    const nextPosition = clampCanvasPosition({
      x: pointer.x - (pointer.x - currentPosition.x) * zoomRatio,
      y: pointer.y - (pointer.y - currentPosition.y) * zoomRatio,
    }, nextZoom, imageSizeRef.current, bounds);

    liveZoom.current = nextZoom;
    livePosition.current = nextPosition;
    window.dispatchEvent(new CustomEvent("image-editor-live-zoom", {
      detail: { zoom: nextZoom },
    }));

    if (!animationFrame.current) {
      animationFrame.current = requestAnimationFrame(() => {
        applyTransform(livePosition.current, liveZoom.current);
        animationFrame.current = null;
      });
    }

    if (viewportCommitTimer.current) {
      clearTimeout(viewportCommitTimer.current);
    }

    viewportCommitTimer.current = setTimeout(() => {
      setViewport({
        zoom: liveZoom.current,
        position: livePosition.current,
      });
    }, WHEEL_COMMIT_DELAY);
  }, [applyTransform, image, setViewport]);

  const getTouchDist = (t1: any, t2: any) => Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
  const getTouchCenter = (t1: any, t2: any) => ({ x: (t1.clientX + t2.clientX) / 2, y: (t1.clientY + t2.clientY) / 2 });

  const handleTouchStart = useCallback((e: any) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      const dist = getTouchDist(e.touches[0], e.touches[1]);
      const center = getTouchCenter(e.touches[0], e.touches[1]);
      pinchRef.current = {
        active: true,
        startDist: dist,
        startZoom: liveZoom.current,
        center,
        startPos: { ...livePosition.current },
        lastCenter: center,
      };
    }
  }, []);

  const handleTouchMove = useCallback((e: any) => {
    if (!pinchRef.current.active || e.touches.length < 2) return;
    e.preventDefault();

    const canvas = canvasRef.current;
    if (!canvas) return;

    const dist = getTouchDist(e.touches[0], e.touches[1]);
    const center = getTouchCenter(e.touches[0], e.touches[1]);
    const bounds = canvas.getBoundingClientRect();

    const pinchScale = dist / pinchRef.current.startDist;
    const nextZoom = clampZoom(pinchRef.current.startZoom * pinchScale);
    const zoomRatio = nextZoom / pinchRef.current.startZoom;

    const anchor = {
      x: pinchRef.current.center.x - bounds.left - bounds.width / 2,
      y: pinchRef.current.center.y - bounds.top - bounds.height / 2,
    };

    const panDx = center.x - (pinchRef.current.lastCenter?.x ?? center.x);
    const panDy = center.y - (pinchRef.current.lastCenter?.y ?? center.y);

    const nextPosition = clampCanvasPosition({
      x: anchor.x - (anchor.x - pinchRef.current.startPos.x) * zoomRatio + panDx,
      y: anchor.y - (anchor.y - pinchRef.current.startPos.y) * zoomRatio + panDy,
    }, nextZoom, imageSizeRef.current, bounds);

    pinchRef.current.lastCenter = center;
    pinchRef.current.startPos = nextPosition;
    pinchRef.current.startDist = dist;
    pinchRef.current.startZoom = nextZoom;
    pinchRef.current.center = center;

    liveZoom.current = nextZoom;
    livePosition.current = nextPosition;

    window.dispatchEvent(new CustomEvent("image-editor-live-zoom", {
      detail: { zoom: nextZoom },
    }));

    if (!animationFrame.current) {
      animationFrame.current = requestAnimationFrame(() => {
        applyTransform(livePosition.current, liveZoom.current);
        animationFrame.current = null;
      });
    }
  }, [applyTransform]);

  const handleTouchEnd = useCallback((e: any) => {
    if (!pinchRef.current.active) return;
    if (e.touches.length < 2) {
      pinchRef.current.active = false;
      setViewport({
        zoom: liveZoom.current,
        position: livePosition.current,
      });
    }
  }, [setViewport]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const observer = new ResizeObserver(() => {
      const size = imageSizeRef.current;
      if (!size.width || !size.height) return;

      if (!hasFitImage.current) {
        if (fitImageToCanvas()) hasFitImage.current = true;
        return;
      }

      if (window.innerWidth <= 620) {
        const bounds = canvas.getBoundingClientRect();
        const clampedPosition = clampCanvasPosition(livePosition.current, liveZoom.current, size, bounds);
        livePosition.current = clampedPosition;
        setPosition(clampedPosition);
        applyTransform(clampedPosition, liveZoom.current);
      }
    });

    const handleFitRequest = () => {
      if (fitImageToCanvas()) {
        hasFitImage.current = true;
      }
    };
    const preventBrowserZoom = (event: any) => {
      const editor = document.querySelector(".image-editor-layout");
      if (event.ctrlKey && editor?.contains(event.target)) {
        event.preventDefault();
      }
    };
    const preventTouchDefault = (event: any) => {
      if (event.touches.length >= 2) {
        event.preventDefault();
      }
    };

    observer.observe(canvas);
    canvas.addEventListener("wheel", handleWheel, { passive: false });
    canvas.addEventListener("touchstart", handleTouchStart, { passive: false });
    canvas.addEventListener("touchmove", handleTouchMove, { passive: false });
    canvas.addEventListener("touchend", handleTouchEnd, { passive: false });
    canvas.addEventListener("touchcancel", handleTouchEnd, { passive: false });
    window.addEventListener("wheel", preventBrowserZoom, { passive: false });
    window.addEventListener("touchmove", preventTouchDefault, { passive: false });
    window.addEventListener("image-editor-fit-canvas", handleFitRequest);

    return () => {
      observer.disconnect();
      canvas.removeEventListener("wheel", handleWheel);
      canvas.removeEventListener("touchstart", handleTouchStart);
      canvas.removeEventListener("touchmove", handleTouchMove);
      canvas.removeEventListener("touchend", handleTouchEnd);
      canvas.removeEventListener("touchcancel", handleTouchEnd);
      window.removeEventListener("wheel", preventBrowserZoom);
      window.removeEventListener("touchmove", preventTouchDefault);
      window.removeEventListener("image-editor-fit-canvas", handleFitRequest);
    };
  }, [applyTransform, fitImageToCanvas, handleWheel, handleTouchStart, handleTouchMove, handleTouchEnd, setPosition]);

  useEffect(() => {
    if (maskCanvasRef?.current && imageSize.width > 0 && imageSize.height > 0) {
      const ctx = maskCanvasRef.current.getContext('2d');
      ctx.clearRect(0, 0, imageSize.width, imageSize.height);
    }
  }, [imageSize.width, imageSize.height, maskCanvasRef]);

  // Handle external mask actions (SAM segmentation, Invert, Clear)
  useEffect(() => {
    const handleApplyMaskEvent = (e: any) => {
      const { maskDataUrl, mode = 'replace', color = maskColor } = e.detail || {};
      if (!maskDataUrl || !maskCanvasRef?.current) return;
      const canvas = maskCanvasRef.current;
      const ctx = canvas.getContext('2d');

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const offCanvas = document.createElement('canvas');
        offCanvas.width = canvas.width;
        offCanvas.height = canvas.height;
        const offCtx = offCanvas.getContext('2d');
        if (!offCtx) return;
        offCtx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const imgData = offCtx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imgData.data;

        // Parse mask tint color
        let clean = String(color || '#ec4899').replace('#', '');
        if (clean.length === 3) clean = clean.split('').map((c) => c + c).join('');
        const num = parseInt(clean, 16) || 0xec4899;
        const r = (num >> 16) & 255;
        const g = (num >> 8) & 255;
        const b = num & 255;

        for (let i = 0; i < data.length; i += 4) {
          // If pixel is selected / high contrast
          const isSelected = (data[i + 3] ?? 0) > 30 && ((data[i] ?? 0) > 40 || (data[i + 1] ?? 0) > 40 || (data[i + 2] ?? 0) > 40);
          if (isSelected) {
            data[i] = r;
            data[i + 1] = g;
            data[i + 2] = b;
            data[i + 3] = 255;
          } else {
            data[i + 3] = 0;
          }
        }
        offCtx.putImageData(imgData, 0, 0);

        if (mode === 'replace') {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.globalCompositeOperation = 'source-over';
          ctx.drawImage(offCanvas, 0, 0);
        } else if (mode === 'add') {
          ctx.globalCompositeOperation = 'source-over';
          ctx.drawImage(offCanvas, 0, 0);
        } else if (mode === 'subtract') {
          ctx.globalCompositeOperation = 'destination-out';
          ctx.drawImage(offCanvas, 0, 0);
          ctx.globalCompositeOperation = 'source-over';
        }
      };
      img.src = maskDataUrl;
    };

    const handleClearMaskEvent = () => {
      if (!maskCanvasRef?.current) return;
      const canvas = maskCanvasRef.current;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };

    const handleInvertMaskEvent = (e: any) => {
      if (!maskCanvasRef?.current) return;
      const { color = maskColor } = e?.detail || {};
      const canvas = maskCanvasRef.current;
      const ctx = canvas.getContext('2d');
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;

      let clean = String(color || '#ec4899').replace('#', '');
      if (clean.length === 3) clean = clean.split('').map((c) => c + c).join('');
      const num = parseInt(clean, 16) || 0xec4899;
      const r = (num >> 16) & 255;
      const g = (num >> 8) & 255;
      const b = num & 255;

      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] > 20) {
          data[i + 3] = 0;
        } else {
          data[i] = r;
          data[i + 1] = g;
          data[i + 2] = b;
          data[i + 3] = 255;
        }
      }
      ctx.putImageData(imgData, 0, 0);
    };

    window.addEventListener('image-editor-apply-mask', handleApplyMaskEvent);
    window.addEventListener('image-editor-clear-mask', handleClearMaskEvent);
    window.addEventListener('image-editor-invert-mask', handleInvertMaskEvent);
    return () => {
      window.removeEventListener('image-editor-apply-mask', handleApplyMaskEvent);
      window.removeEventListener('image-editor-clear-mask', handleClearMaskEvent);
      window.removeEventListener('image-editor-invert-mask', handleInvertMaskEvent);
    };
  }, [maskCanvasRef, maskColor]);

  const getCanvasPoint = (e: any, canvasElement: any) => {
    const rect = canvasElement.getBoundingClientRect();
    const clientX = e.clientX ?? (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
    const clientY = e.clientY ?? (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
    return {
      x: (clientX - rect.left) * (canvasElement.width / rect.width),
      y: (clientY - rect.top) * (canvasElement.height / rect.height),
    };
  };

  const isDrawing = useRef(false);
  const lastPoint = useRef({ x: 0, y: 0 });

  const handlePointerDown = (e: any) => {
    if (pinchRef.current.active) return;
    if (isDraggingDivider.current) return;

    if (selectedTool === 'subject-mask' && maskPointMode && maskCanvasRef?.current) {
      const pt = getCanvasPoint(e, maskCanvasRef.current);
      window.dispatchEvent(new CustomEvent('image-editor-point-clicked', {
        detail: {
          x: pt.x / (maskCanvasRef.current.width || 1),
          y: pt.y / (maskCanvasRef.current.height || 1),
          pixelX: Math.round(pt.x),
          pixelY: Math.round(pt.y)
        }
      }));
      return;
    }

    if (isMaskTool && maskCanvasRef?.current) {
      isDrawing.current = true;
      lastPoint.current = getCanvasPoint(e, maskCanvasRef.current);
      const ctx = maskCanvasRef.current.getContext('2d');
      ctx.beginPath();
      ctx.arc(lastPoint.current.x, lastPoint.current.y, brushSize / 2, 0, Math.PI * 2);
      ctx.fillStyle = fillMode === 'eraser' ? 'rgba(0,0,0,1)' : maskColor;
      ctx.globalCompositeOperation = fillMode === 'eraser' ? 'destination-out' : 'source-over';
      ctx.fill();
      return;
    }

    if (e.target.closest && e.target.closest('.canvas-compare-divider')) {
      return;
    }

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignored
    }
    setIsDragging(true);

    dragStart.current = {
      x: e.clientX - livePosition.current.x,
      y: e.clientY - livePosition.current.y,
    };
  };

  const handlePointerMove = (e: any) => {
    if (pinchRef.current.active) return;

    if (isDraggingDivider.current && imageRef.current) {
      const rect = imageRef.current.getBoundingClientRect();
      if (rect.width > 0) {
        const percentage = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
        setComparePosition(percentage);
      }
      return;
    }

    if (isDrawing.current && maskCanvasRef?.current) {
      const ctx = maskCanvasRef.current.getContext('2d');
      const point = getCanvasPoint(e, maskCanvasRef.current);
      
      ctx.beginPath();
      ctx.moveTo(lastPoint.current.x, lastPoint.current.y);
      ctx.lineTo(point.x, point.y);
      ctx.globalCompositeOperation = fillMode === 'eraser' ? 'destination-out' : 'source-over';
      ctx.strokeStyle = maskColor;
      ctx.lineWidth = brushSize;
      ctx.lineCap = 'round';
      ctx.stroke();
      
      lastPoint.current = point;
      return;
    }

    if (!isDragging) return;

    const nextPosition = {
      x: e.clientX - dragStart.current.x,
      y: e.clientY - dragStart.current.y,
    };
    const canvas = canvasRef.current;
    livePosition.current = canvas
      ? clampCanvasPosition(nextPosition, liveZoom.current, imageSizeRef.current, canvas.getBoundingClientRect())
      : nextPosition;

    if (animationFrame.current) return;

    animationFrame.current = requestAnimationFrame(() => {
      applyTransform(livePosition.current, liveZoom.current);
      animationFrame.current = null;
    });
  };

  const handlePointerUp = (e: any) => {
    if (isDraggingDivider.current) {
      isDraggingDivider.current = false;
      return;
    }

    if (isDrawing.current) {
      isDrawing.current = false;
      return;
    }

    setIsDragging(false);
    if (animationFrame.current) {
      cancelAnimationFrame(animationFrame.current);
      animationFrame.current = null;
    }
    const canvas = canvasRef.current;
    const clampedPosition = canvas
      ? clampCanvasPosition(livePosition.current, liveZoom.current, imageSizeRef.current, canvas.getBoundingClientRect())
      : livePosition.current;

    livePosition.current = clampedPosition;
    applyTransform(clampedPosition, liveZoom.current);
    setPosition(clampedPosition);

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignored
    }
  };

  const resetView = () => {
    if (fitImageToCanvas()) {
      hasFitImage.current = true;
    }
  };

  const isSplitActive = compareMode === 'split' && Boolean(baselineBeforeSrc);
  const showBeforeImage = (isSplitActive || isHoldingCompare) && Boolean(baselineBeforeSrc);

  return (
    <div
      ref={canvasRef}
      className={`image-editor-canvas ${isDragging ? "dragging" : ""}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDoubleClick={resetView}
    >
      {image ? (
        <div
          ref={layerWrapperRef}
          className="canvas-image-layer-wrapper"
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: imageSize.width ? `${imageSize.width}px` : "auto",
            height: imageSize.height ? `${imageSize.height}px` : "auto",
            transform: getCanvasTransform(position, zoom),
            transformOrigin: "center center",
          }}
        >
          {showBeforeImage && (
            <img
              src={baselineBeforeSrc || undefined}
              alt="before-canvas"
              className="canvas-image canvas-before-image"
              crossOrigin="anonymous"
              draggable={false}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
                userSelect: 'none',
              }}
            />
          )}

          <img
            ref={(node) => {
              imageRef.current = node;
              if (typeof ref === "function") ref(node);
              else if (ref) ref.current = node;
            }}
            src={image.src}
            alt="canvas"
            className="canvas-image"
            crossOrigin="anonymous"
            draggable={false}
            onLoad={handleImageLoad}
            style={{
              filter: imageFilter,
              width: '100%',
              height: '100%',
              display: 'block',
              clipPath: isHoldingCompare
                ? 'polygon(100% 0, 100% 0, 100% 100%, 100% 100%)'
                : isSplitActive
                ? `polygon(${comparePosition}% 0, 100% 0, 100% 100%, ${comparePosition}% 100%)`
                : 'none',
            }}
          />

          {isSplitActive && !isHoldingCompare && (
            <div
              className="canvas-compare-divider"
              style={{ left: `${comparePosition}%` }}
              onPointerDown={(e) => {
                e.stopPropagation();
                isDraggingDivider.current = true;
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {}
              }}
              onPointerUp={(e) => {
                isDraggingDivider.current = false;
                try {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                } catch {}
              }}
            >
              <div className="compare-divider-line" />
              <div className="compare-divider-handle" title="Drag to compare before & after">
                <span>‹</span>
                <span>›</span>
              </div>
              <div className="compare-tag compare-tag-before">Before</div>
              <div className="compare-tag compare-tag-after">After</div>
            </div>
          )}

          <canvas
            ref={maskCanvasRef}
            width={imageSize.width || 0}
            height={imageSize.height || 0}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              maxWidth: "none",
              maxHeight: "none",
              zIndex: 10,
              opacity: isMaskTool ? maskOpacity : 0,
              pointerEvents: isMaskTool ? 'auto' : 'none',
              touchAction: 'none',
              cursor: isMaskTool
                ? (maskPointMode
                    ? 'crosshair'
                    : `url('data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${brushSize * zoom}" height="${brushSize * zoom}" viewBox="0 0 ${brushSize * zoom} ${brushSize * zoom}"><circle cx="${(brushSize * zoom) / 2}" cy="${(brushSize * zoom) / 2}" r="${Math.max(0, (brushSize * zoom) / 2 - 1)}" fill="none" stroke="${maskColor}" stroke-width="1.5" /><circle cx="${(brushSize * zoom) / 2}" cy="${(brushSize * zoom) / 2}" r="${Math.max(0, (brushSize * zoom) / 2 - 2)}" fill="none" stroke="white" stroke-width="1" /></svg>`)}') ${(brushSize * zoom) / 2} ${(brushSize * zoom) / 2}, crosshair`)
                : 'default',
            }}
          />

          {adjustments.vignette > 0 && (
            <div 
              ref={vignetteRef}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                boxShadow: `inset 0 0 ${adjustments.vignette * 3}px ${adjustments.vignette}px rgba(0,0,0,${adjustments.vignette / 120})`,
                pointerEvents: 'none',
                borderRadius: '4px',
              }}
            />
          )}
        </div>
      ) : (
        <div className="canvas-empty">Upload an image to start editing</div>
      )}
    </div>
  );
});

const Canvas = forwardRef<any, any>(function Canvas({ maskRef, onClose, onExport }, ref) {
  const fallbackMaskRef = useRef<any>(null);
  const stableMaskRef = maskRef || fallbackMaskRef;
  const image = useEditorStore((state) => state.image);
  const zoom = useEditorStore((state) => state.zoom);
  const position = useEditorStore((state) => state.position);
  const setPosition = useEditorStore((state) => state.setPosition);
  const setViewport = useEditorStore((state) => state.setViewport);
  const adjustments = useEditorStore((state) => state.adjustments);
  const selectedTool = useEditorStore((state) => state.selectedTool);
  const brushSize = useEditorStore((state) => state.brushSize);
  const fillMode = useEditorStore((state) => state.fillMode);
  const error = useEditorStore((state) => state.error);
  const compareMode = useEditorStore((state) => state.compareMode);
  const setCompareMode = useEditorStore((state) => state.setCompareMode);
  const previousImageSrc = useEditorStore((state) => state.previousImageSrc);
  const isHoldingCompare = useEditorStore((state) => state.isHoldingCompare);
  const setIsHoldingCompare = useEditorStore((state) => state.setIsHoldingCompare);
  const history = useEditorStore((state) => state.history);

  const hasCompareImage = Boolean(previousImageSrc || (history?.length > 1));
  const imageFilter = useMemo(() => getImageFilter(adjustments), [adjustments]);

  return (
    <section className="image-editor-canvas-shell" aria-label="Image canvas">
      {image && (
        <div className="canvas-action-bar" aria-label="Canvas actions">
          {hasCompareImage && (
            <>
              <button
                type="button"
                className={`canvas-compare-btn ${compareMode === 'split' ? 'active' : ''}`}
                onClick={() => setCompareMode(compareMode === 'split' ? 'off' : 'split')}
                aria-label="Toggle Split Compare"
                title="Toggle Split-Screen Compare (or hold \ key)"
              >
                <Columns size={15} />
                <span>Compare</span>
              </button>

              <button
                type="button"
                className={`canvas-hold-btn ${isHoldingCompare ? 'active' : ''}`}
                onPointerDown={() => setIsHoldingCompare(true)}
                onPointerUp={() => setIsHoldingCompare(false)}
                onPointerLeave={() => setIsHoldingCompare(false)}
                aria-label="Hold Original"
                title="Hold to preview Original (\)"
              >
                <Eye size={15} />
                <span>Hold Original</span>
              </button>
            </>
          )}

          <button type="button" className="canvas-export-btn" onClick={onExport} aria-label="Export project" title="Export project">
            <FiDownload size={16} />
            <span>Export</span>
          </button>
          <button type="button" className="canvas-close-btn" onClick={onClose} aria-label="Close project" title="Close project">
            <FiX size={20} />
          </button>
        </div>
      )}
      <AdvancedSVGFilter adjustments={adjustments} />
      <CanvasViewport
        key={image?.src || "empty-canvas"}
        ref={ref}
        maskCanvasRef={stableMaskRef}
        image={image}
        zoom={zoom}
        position={position}
        setPosition={setPosition}
        setViewport={setViewport}
        imageFilter={imageFilter}
        adjustments={adjustments}
        selectedTool={selectedTool}
        brushSize={brushSize}
        fillMode={fillMode}
      />
      <BottomToolbar />

      {error && <div className="editor-error">{error}</div>}
    </section>
  );
});

export default Canvas;
