import L from "leaflet";

// Safeguard Leaflet Canvas renderer against undefined/null _ctx during async redraws or map unmounting
if (typeof window !== "undefined" && L && L.Canvas) {
  const canvasProto = L.Canvas.prototype as any;
  if (canvasProto && !canvasProto._safeguardedCtx) {
    canvasProto._safeguardedCtx = true;

    const originalClear = canvasProto._clear;
    if (originalClear) {
      canvasProto._clear = function (this: any) {
        if (!this._ctx) return;
        return originalClear.call(this);
      };
    }

    const originalRedraw = canvasProto._redraw;
    if (originalRedraw) {
      canvasProto._redraw = function (this: any) {
        if (!this._ctx) return;
        return originalRedraw.call(this);
      };
    }
  }
}

export default L;
