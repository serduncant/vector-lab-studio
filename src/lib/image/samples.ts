/** Procedural sample gallery (drawn locally, no network). */
export interface Sample { id: string; label: string; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void }

export const SAMPLES: Sample[] = [
  {
    id: "logo", label: "Logo Multicolor",
    draw: (c, w, h) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h);
      c.fillStyle = "#1e3a8a"; c.beginPath(); c.roundRect(150, 90, 300, 300, 60); c.fill();
      c.fillStyle = "#f59e0b"; c.beginPath(); c.arc(300, 240, 105, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#ef4444"; c.beginPath(); c.moveTo(300, 160); c.lineTo(380, 300); c.lineTo(220, 300); c.closePath(); c.fill();
      c.fillStyle = "#10b981"; c.beginPath(); c.arc(470, 110, 40, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#111827"; c.font = "bold 54px sans-serif"; c.textAlign = "center"; c.fillText("VECTOR", 300, 450);
    },
  },
  {
    id: "illustration", label: "Ilustración",
    draw: (c, w, h) => {
      c.fillStyle = "#bfdbfe"; c.fillRect(0, 0, w, h);
      c.fillStyle = "#fde047"; c.beginPath(); c.arc(470, 110, 55, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#64748b"; c.beginPath(); c.moveTo(0, 360); c.lineTo(170, 150); c.lineTo(330, 360); c.fill();
      c.fillStyle = "#475569"; c.beginPath(); c.moveTo(200, 360); c.lineTo(400, 120); c.lineTo(600, 360); c.fill();
      c.fillStyle = "#f8fafc"; c.beginPath(); c.moveTo(400, 120); c.lineTo(445, 175); c.lineTo(355, 175); c.fill();
      c.fillStyle = "#22c55e"; c.fillRect(0, 340, w, h - 340);
      for (const x of [80, 150, 480, 540]) {
        c.fillStyle = "#78350f"; c.fillRect(x - 6, 370, 12, 40);
        c.fillStyle = "#166534"; c.beginPath(); c.moveTo(x, 280); c.lineTo(x + 35, 375); c.lineTo(x - 35, 375); c.fill();
      }
    },
  },
  {
    id: "portrait", label: "Retrato",
    draw: (c, w, h) => {
      const bg = c.createLinearGradient(0, 0, w, h); bg.addColorStop(0, "#334155"); bg.addColorStop(1, "#0f172a");
      c.fillStyle = bg; c.fillRect(0, 0, w, h);
      c.fillStyle = "#1c1917"; c.beginPath(); c.ellipse(300, 210, 130, 150, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#7c2d12"; c.beginPath(); c.ellipse(300, 470, 170, 120, 0, 0, Math.PI * 2); c.fill();
      const skin = c.createRadialGradient(270, 220, 20, 300, 250, 140); skin.addColorStop(0, "#fcd9b8"); skin.addColorStop(1, "#c08457");
      c.fillStyle = skin; c.beginPath(); c.ellipse(300, 250, 100, 125, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#1c1917"; c.beginPath(); c.ellipse(300, 150, 110, 50, 0, Math.PI, 0); c.fill();
      c.fillStyle = "#292524"; for (const x of [262, 338]) { c.beginPath(); c.ellipse(x, 240, 12, 8, 0, 0, Math.PI * 2); c.fill(); }
      c.strokeStyle = "#9f1239"; c.lineWidth = 6; c.beginPath(); c.arc(300, 300, 30, 0.2, Math.PI - 0.2); c.stroke();
    },
  },
  {
    id: "ink", label: "Boceto a tinta",
    draw: (c, w, h) => {
      c.fillStyle = "#fafaf9"; c.fillRect(0, 0, w, h);
      c.strokeStyle = "#0c0a09"; c.lineCap = "round"; c.lineJoin = "round";
      c.lineWidth = 7; c.beginPath(); c.moveTo(120, 380); c.bezierCurveTo(160, 120, 320, 80, 420, 200); c.bezierCurveTo(480, 270, 430, 380, 330, 370); c.stroke();
      c.lineWidth = 4; c.beginPath(); c.arc(300, 240, 60, 0, Math.PI * 2); c.stroke();
      c.lineWidth = 2;
      for (let i = 0; i < 14; i++) { c.beginPath(); c.moveTo(380 + i * 10, 420); c.lineTo(420 + i * 10, 340); c.stroke(); }
      c.lineWidth = 10; c.beginPath(); c.moveTo(90, 440); c.quadraticCurveTo(300, 470, 520, 430); c.stroke();
    },
  },
];

export function renderSample(s: Sample, w = 600, h = 480): Promise<Blob> {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  s.draw(c.getContext("2d")!, w, h);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("toBlob failed"))), "image/png"));
}
