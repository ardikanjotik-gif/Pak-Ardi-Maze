import React, { useRef, useEffect, useState } from "react";

// Pak Ardi Maze - React component (single-file). Paste into a React app or preview in Canvas.
// Features:
// - Canvas 600x600
// - Randomized DFS maze generator
// - Player "Pak Ardi" moved with arrow keys
// - Bright/professional visual style (gradients, soft shadows)
// - Timer, level / difficulty, best time stored in localStorage
// - Simple win animation & sound effect (WebAudio tone)

export default function PakArdiMaze() {
  const canvasRef = useRef(null);
  const [cols, setCols] = useState(15); // change to make maze denser/sparser
  const [rows, setRows] = useState(15);
  const [cellSize, setCellSize] = useState(40); // will be recalculated
  const [maze, setMaze] = useState(null);
  const [player, setPlayer] = useState({ r: 0, c: 0 });
  const [exitCell, setExitCell] = useState({ r: 0, c: 0 });
  const [running, setRunning] = useState(false);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const timerRef = useRef(null);
  const [bestTime, setBestTime] = useState(() => {
    const v = localStorage.getItem("pak_ardi_best_time");
    return v ? Number(v) : null;
  });
  const [message, setMessage] = useState("");
  const [difficulty, setDifficulty] = useState("Normal");

  // Maze generator using Recursive Backtracker
  function generateMaze(rCount, cCount) {
    const total = rCount * cCount;
    // Each cell: walls {top,right,bottom,left}, visited
    const grid = Array.from({ length: rCount }, () =>
      Array.from({ length: cCount }, () => ({ walls: [true, true, true, true], visited: false }))
    );

    const stack = [];
    const startR = 0, startC = 0;
    grid[startR][startC].visited = true;
    let visitedCount = 1;
    let cur = { r: startR, c: startC };

    function neighbors(cell) {
      const list = [];
      const { r, c } = cell;
      if (r > 0 && !grid[r - 1][c].visited) list.push({ r: r - 1, c, dir: 0 }); // top
      if (c < cCount - 1 && !grid[r][c + 1].visited) list.push({ r, c: c + 1, dir: 1 }); // right
      if (r < rCount - 1 && !grid[r + 1][c].visited) list.push({ r: r + 1, c, dir: 2 }); // bottom
      if (c > 0 && !grid[r][c - 1].visited) list.push({ r, c: c - 1, dir: 3 }); // left
      return list;
    }

    while (visitedCount < total) {
      const nbs = neighbors(cur);
      if (nbs.length) {
        const chosen = nbs[Math.floor(Math.random() * nbs.length)];
        // remove wall between cur and chosen
        const dr = chosen.r - cur.r;
        const dc = chosen.c - cur.c;
        if (dr === -1) {
          // chosen is top
          grid[cur.r][cur.c].walls[0] = false;
          grid[chosen.r][chosen.c].walls[2] = false;
        } else if (dc === 1) {
          grid[cur.r][cur.c].walls[1] = false;
          grid[chosen.r][chosen.c].walls[3] = false;
        } else if (dr === 1) {
          grid[cur.r][cur.c].walls[2] = false;
          grid[chosen.r][chosen.c].walls[0] = false;
        } else if (dc === -1) {
          grid[cur.r][cur.c].walls[3] = false;
          grid[chosen.r][chosen.c].walls[1] = false;
        }
        stack.push(cur);
        cur = { r: chosen.r, c: chosen.c };
        grid[cur.r][cur.c].visited = true;
        visitedCount++;
      } else if (stack.length) {
        cur = stack.pop();
      }
    }

    // Reset visited markers for potential pathfinding/visual
    for (let r = 0; r < rCount; r++) for (let c = 0; c < cCount; c++) grid[r][c].visited = false;
    return grid;
  }

  // Initialize or restart game
  function initGame(d) {
    setMessage("");
    let c = 15, r = 15;
    if (d === "Easy") { c = 11; r = 11; }
    else if (d === "Hard") { c = 21; r = 21; }
    setCols(c); setRows(r);
    // cell size calculated to fit 600x600
    const size = Math.floor(600 / Math.max(c, r));
    setCellSize(size);
    const mz = generateMaze(r, c);
    setMaze(mz);
    setPlayer({ r: 0, c: 0 });
    // place exit at bottom-right
    setExitCell({ r: r - 1, c: c - 1 });
    setTimeElapsed(0);
    setRunning(false);
  }

  // Drawing function
  function draw(nowMaze, p, exit) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;

    // background gradient (bright & modern)
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, "#fff7ed");
    bgGrad.addColorStop(1, "#e8f9ff");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const colsLocal = nowMaze[0].length;
    const rowsLocal = nowMaze.length;
    const size = cellSize;

    // offset to center maze
    const totalW = colsLocal * size;
    const totalH = rowsLocal * size;
    const offsetX = Math.floor((W - totalW) / 2);
    const offsetY = Math.floor((H - totalH) / 2);

    // Draw cells: floor with soft shadows
    for (let r = 0; r < rowsLocal; r++) {
      for (let c = 0; c < colsLocal; c++) {
        const x = offsetX + c * size;
        const y = offsetY + r * size;
        // floor tile
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(x + 2, y + 2, size - 4, size - 4);
        // subtle tile gradient
        const g = ctx.createLinearGradient(x, y, x + size, y + size);
        g.addColorStop(0, "rgba(255,255,255,0.95)");
        g.addColorStop(1, "rgba(240,250,255,0.8)");
        ctx.fillStyle = g;
        ctx.fillRect(x + 2, y + 2, size - 4, size - 4);

        // walls
        ctx.strokeStyle = "#2b2b2b";
        ctx.lineWidth = Math.max(2, Math.floor(size * 0.08));
        const walls = nowMaze[r][c].walls;
        if (walls[0]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + size, y); ctx.stroke(); }
        if (walls[1]) { ctx.beginPath(); ctx.moveTo(x + size, y); ctx.lineTo(x + size, y + size); ctx.stroke(); }
        if (walls[2]) { ctx.beginPath(); ctx.moveTo(x, y + size); ctx.lineTo(x + size, y + size); ctx.stroke(); }
        if (walls[3]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + size); ctx.stroke(); }
      }
    }

    // draw exit cell as bright carrot / door
    const ex = offsetX + exit.c * size + size / 2;
    const ey = offsetY + exit.r * size + size / 2;
    // carrot body (stylized)
    ctx.save();
    ctx.translate(ex, ey);
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.28, size * 0.18, Math.PI / 8, 0, 2 * Math.PI);
    ctx.fillStyle = "#ff9f1c"; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = "#cc7a00"; ctx.stroke();
    // carrot leaves
    ctx.beginPath(); ctx.moveTo(-6, -12); ctx.lineTo(-12, -20); ctx.lineTo(-4, -18); ctx.moveTo(6, -12); ctx.lineTo(12, -20); ctx.lineTo(4, -18);
    ctx.strokeStyle = "#0bb14b"; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();

    // draw player Pak Ardi as a friendly rounded figure
    const px = offsetX + p.c * size + size / 2;
    const py = offsetY + p.r * size + size / 2;

    // soft shadow
    ctx.beginPath(); ctx.ellipse(px, py + size * 0.28, size * 0.28, size * 0.12, 0, 0, 2 * Math.PI);
    ctx.fillStyle = "rgba(30,30,30,0.12)"; ctx.fill();

    // body circle
    ctx.beginPath(); ctx.arc(px, py, size * 0.32, 0, Math.PI * 2);
    // gradient for body
    const grad = ctx.createRadialGradient(px - size * 0.08, py - size * 0.12, size * 0.05, px, py, size * 0.5);
    grad.addColorStop(0, "#6dd3ff"); grad.addColorStop(1, "#0077c2");
    ctx.fillStyle = grad; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = "#004c7a"; ctx.stroke();

    // face (eyes + smile)
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(px - size * 0.09, py - size * 0.04, size * 0.05, 0, 2 * Math.PI); ctx.fill();
    ctx.beginPath(); ctx.arc(px + size * 0.09, py - size * 0.04, size * 0.05, 0, 2 * Math.PI); ctx.fill();
    ctx.fillStyle = "#1b1b1b"; ctx.beginPath(); ctx.arc(px - size * 0.09, py - size * 0.04, size * 0.02, 0, 2 * Math.PI); ctx.fill();
    ctx.beginPath(); ctx.arc(px + size * 0.09, py - size * 0.04, size * 0.02, 0, 2 * Math.PI); ctx.fill();
    ctx.beginPath(); ctx.arc(px, py + size * 0.06, size * 0.08, 0, Math.PI); ctx.strokeStyle = "#0b2b3a"; ctx.lineWidth = 2; ctx.stroke();

    // small nameplate
    ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.font = `${Math.max(10, Math.floor(size * 0.13))}px sans-serif`;
    ctx.textAlign = "center"; ctx.fillText("Pak Ardi", px, py + size * 0.6);
  }

  // Movement handler with wall collision check
  function tryMove(dir) {
    if (!maze) return;
    const { r, c } = player;
    const cell = maze[r][c];
    // dir: 0 up, 1 right, 2 down, 3 left
    if (!cell.walls[dir]) {
      let nr = r, nc = c;
      if (dir === 0) nr = r - 1;
      if (dir === 1) nc = c + 1;
      if (dir === 2) nr = r + 1;
      if (dir === 3) nc = c - 1;
      setPlayer({ r: nr, c: nc });
      // start timer when first move
      if (!running) startTimer();
      // check win
      if (nr === exitCell.r && nc === exitCell.c) handleWin();
    } else {
      // bump sound / small feedback
      playBumpTone();
    }
  }

  // simple WebAudio tones for feedback
  function playWinTone() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine"; o.frequency.value = 880;
      g.gain.value = 0.0001;
      o.connect(g); g.connect(ctx.destination);
      o.start();
      g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.7);
      o.stop(ctx.currentTime + 0.75);
    } catch (e) {}
  }
  function playBumpTone() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = "square"; o.frequency.value = 220; g.gain.value = 0.0001; o.connect(g); g.connect(ctx.destination);
      o.start(); g.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.2);
      o.stop(ctx.currentTime + 0.25);
    } catch (e) {}
  }

  function handleWin() {
    stopTimer();
    setRunning(false);
    setMessage("Selamat! Pak Ardi berhasil keluar dari labirin!");
    playWinTone();
    // update best time
    if (bestTime === null || timeElapsed < bestTime) {
      localStorage.setItem("pak_ardi_best_time", String(timeElapsed));
      setBestTime(timeElapsed);
    }
  }

  function startTimer() {
    setRunning(true);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => setTimeElapsed(t => t + 0.1), 100);
  }
  function stopTimer() { if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; } }

  // Key listeners
  useEffect(() => {
    function onKey(e) {
      if (e.key === "ArrowUp") { e.preventDefault(); tryMove(0); }
      if (e.key === "ArrowRight") { e.preventDefault(); tryMove(1); }
      if (e.key === "ArrowDown") { e.preventDefault(); tryMove(2); }
      if (e.key === "ArrowLeft") { e.preventDefault(); tryMove(3); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [maze, player, running, exitCell, timeElapsed]);

  // draw on maze or player change
  useEffect(() => {
    if (!maze) return;
    draw(maze, player, exitCell);
  }, [maze, player, exitCell, cellSize]);

  // initialize first time
  useEffect(() => { initGame(difficulty); return () => stopTimer(); }, []);

  // UI helpers
  function handleRestart() { initGame(difficulty); }
  function handleNewMaze() { initGame(difficulty); }
  function handleDifficultyChange(e) { const d = e.target.value; setDifficulty(d); initGame(d); }

  return (
    <div className="p-4 max-w-3xl mx-auto font-sans">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-2xl font-bold">Pak Ardi: Maze Adventure</h2>
        <div className="text-sm text-gray-600">Mode: {difficulty}</div>
      </div>

      <div className="bg-white rounded-2xl shadow-lg p-3 flex flex-col md:flex-row gap-4">
        <div className="flex-shrink-0">
          <canvas ref={canvasRef} width={600} height={600} style={{ width: 600, height: 600, borderRadius: 12, boxShadow: '0 10px 25px rgba(0,0,0,0.12)' }} />
        </div>

        <div className="flex-1 min-w-[220px]">
          <div className="mb-3">
            <div className="text-sm font-semibold">Petunjuk Kontrol</div>
            <div className="text-xs text-gray-700">Gunakan tombol panah pada keyboard untuk menggerakkan Pak Ardi.</div>
            <ul className="mt-2 text-sm">
              <li>⬆️ Panah Atas: Gerak ke atas</li>
              <li>⬇️ Panah Bawah: Gerak ke bawah</li>
              <li>⬅️ Panah Kiri: Gerak ke kiri</li>
              <li>➡️ Panah Kanan: Gerak ke kanan</li>
            </ul>
          </div>

          <div className="mb-3">
            <label className="text-sm font-semibold">Kesulitan</label>
            <select value={difficulty} onChange={handleDifficultyChange} className="block mt-1 p-2 rounded-md border">
              <option>Easy</option>
              <option>Normal</option>
              <option>Hard</option>
            </select>
          </div>

          <div className="mb-3 grid grid-cols-2 gap-2">
            <button onClick={handleRestart} className="py-2 rounded-lg font-medium shadow-sm">Mulai Ulang</button>
            <button onClick={handleNewMaze} className="py-2 rounded-lg font-medium shadow-sm">Buat Labirin Baru</button>
          </div>

          <div className="mb-2">
            <div className="text-sm">Waktu: <strong>{timeElapsed.toFixed(1)} s</strong></div>
            <div className="text-sm">Best: <strong>{bestTime !== null ? bestTime.toFixed(1) + ' s' : '-'}</strong></div>
          </div>

          <div className="mb-2">
            <div className="text-sm font-semibold">Manfaat Latihan (untuk persiapan Bebras)</div>
            <ul className="text-xs list-disc ml-5">
              <li>Melatih pemecahan masalah (decomposition)</li>
              <li>Berpikir algoritmik: menyusun urutan langkah</li>
              <li>Mengenali pola dan strategi (pattern recognition)</li>
              <li>Menguji ketekunan, debugging dan revisi strategi</li>
            </ul>
          </div>

          <div className="mt-3">
            <div className="text-green-700 font-semibold">{message}</div>
          </div>

        </div>
      </div>

      <div className="mt-3 text-xs text-gray-600">Tip: Tekan tombol panah untuk memulai. Game menyimpan skor terbaik di browser.</div>
    </div>
  );
}
