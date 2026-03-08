/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Timer, RotateCcw, Play, Info, ChevronRight, BarChart3 } from 'lucide-react';

// --- Types ---
type GameStatus = 'idle' | 'playing' | 'finished';

interface Color {
  h: number;
  s: number;
  l: number;
}

// --- Constants ---
const INITIAL_TIME = 30;
const TIME_BONUS = 2;
const MAX_GRID_SIZE = 8;

export default function App() {
  const [status, setStatus] = useState<GameStatus>('idle');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(INITIAL_TIME);
  const [level, setLevel] = useState(1);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [baseColor, setBaseColor] = useState<Color>({ h: 0, s: 0, l: 0 });
  const [diffIndex, setDiffIndex] = useState(-1);
  const [diffColor, setDiffColor] = useState<Color>({ h: 0, s: 0, l: 0 });
  const [history, setHistory] = useState<{ level: number; diff: number }[]>([]);
  const [wrongClickIndex, setWrongClickIndex] = useState<number | null>(null);
  const [highScore, setHighScore] = useState(() => {
    const saved = localStorage.getItem('chroma-vision-highscore');
    return saved ? parseInt(saved, 10) : 0;
  });

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Calculate grid size based on level
  const gridSize = Math.min(MAX_GRID_SIZE, Math.floor(level / 5) + 2);

  // --- Helpers ---
  const generateLevel = useCallback(() => {
    const h = Math.floor(Math.random() * 360);
    const s = 30 + Math.floor(Math.random() * 50); // 30-80%
    const l = 35 + Math.floor(Math.random() * 30); // 35-65%
    
    const base: Color = { h, s, l };
    
    // Difficulty calculation: difference decreases as level increases
    const diffAmount = Math.max(0.8, 18 * Math.pow(0.92, level - 1));
    
    // Randomly decide which property to vary (L is most common, then S, then H)
    const rand = Math.random();
    let diff: Color;
    
    if (rand < 0.7) {
      // Vary Lightness
      const isLighter = Math.random() > 0.5;
      diff = { ...base, l: isLighter ? Math.min(95, l + diffAmount) : Math.max(5, l - diffAmount) };
    } else if (rand < 0.9) {
      // Vary Saturation
      const isMoreSaturated = Math.random() > 0.5;
      diff = { ...base, s: isMoreSaturated ? Math.min(100, s + diffAmount * 1.5) : Math.max(0, s - diffAmount * 1.5) };
    } else {
      // Vary Hue
      diff = { ...base, h: (h + (Math.random() > 0.5 ? diffAmount * 2 : -diffAmount * 2) + 360) % 360 };
    }

    setBaseColor(base);
    setDiffColor(diff);
    setDiffIndex(Math.floor(Math.random() * (gridSize * gridSize)));
    setWrongClickIndex(null);
  }, [level, gridSize]);

  const startGame = () => {
    setScore(0);
    setLevel(1);
    setCombo(0);
    setMaxCombo(0);
    setTimeLeft(INITIAL_TIME);
    setHistory([]);
    setStatus('playing');
    generateLevel();
  };

  const handleBlockClick = (index: number) => {
    if (status !== 'playing') return;

    if (index === diffIndex) {
      // Correct!
      const currentDiff = Math.abs(baseColor.l - diffColor.l) || Math.abs(baseColor.s - diffColor.s) || Math.abs(baseColor.h - diffColor.h);
      setHistory(prev => [...prev, { level, diff: currentDiff }]);
      
      const newCombo = combo + 1;
      setCombo(newCombo);
      if (newCombo > maxCombo) setMaxCombo(newCombo);
      
      // Bonus score based on combo
      const points = 1 + Math.floor(newCombo / 5);
      setScore(s => s + points);
      
      setLevel(l => l + 1);
      
      // Time bonus scales down as level increases
      const bonus = Math.max(0.5, TIME_BONUS * Math.pow(0.95, level / 10));
      setTimeLeft(t => Math.min(INITIAL_TIME, t + bonus));
      
      generateLevel();
    } else {
      // Wrong! Penalty
      setCombo(0);
      setWrongClickIndex(index);
      setTimeLeft(t => Math.max(0, t - 4));
      
      // Brief delay before clearing the wrong click highlight
      setTimeout(() => setWrongClickIndex(null), 400);
    }
  };

  const shareScore = () => {
    const text = `我在 Chroma Vision 色准挑战中获得了 ${score} 分！达到了第 ${level} 关。快来挑战你的色彩敏感度吧！`;
    navigator.clipboard.writeText(text).then(() => {
      alert('分数已复制到剪贴板！');
    });
  };

  // --- Effects ---
  useEffect(() => {
    if (status === 'finished' && score > highScore) {
      setHighScore(score);
      localStorage.setItem('chroma-vision-highscore', score.toString());
    }
  }, [status, score, highScore]);

  useEffect(() => {
    if (status === 'playing' && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 0.1) {
            setStatus('finished');
            return 0;
          }
          return Math.max(0, t - 0.1);
        });
      }, 100);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [status, timeLeft]);

  // --- Render Helpers ---
  const colorToCss = (c: Color) => `hsl(${c.h}, ${c.s}%, ${c.l}%)`;

  return (
    <div className="min-h-screen artistic-bg text-[#1C1917] font-sans selection:bg-emerald-100 overflow-x-hidden">
      {/* Floating Aura Elements */}
      <div className="floating-aura bg-emerald-400 top-[-10%] left-[-10%]" />
      <div className="floating-aura bg-blue-400 bottom-[-10%] right-[-10%] animation-delay-2000" style={{ animationDelay: '-5s' }} />
      
      {/* Header */}
      <header className="max-w-2xl mx-auto pt-8 px-6 flex justify-between items-end border-b border-stone-200 pb-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tighter uppercase italic">Chroma Vision</h1>
          <p className="text-xs font-mono text-stone-500 uppercase tracking-widest mt-1">艺术生色彩敏感度挑战</p>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-2 text-stone-400">
            <Trophy size={14} />
            <span className="text-xs font-mono uppercase tracking-wider">最高分: {highScore}</span>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-8 md:py-12">
        <AnimatePresence mode="wait">
          {status === 'idle' && (
            <motion.div
              key="idle"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8 text-center"
            >
              <div className="bg-white p-8 rounded-3xl shadow-sm border border-stone-200">
                <div className="w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-200">
                  <Play className="text-white ml-1" fill="currentColor" />
                </div>
                <h2 className="text-2xl font-semibold mb-4">准备好测试你的眼力了吗？</h2>
                <p className="text-stone-500 max-w-md mx-auto leading-relaxed">
                  在色块矩阵中找出那个颜色略有不同的方块。
                  <br />
                  <span className="text-emerald-600 font-bold">新功能：</span> 网格大小会随关卡动态增加，挑战极限！
                </p>
              </div>
              
              <button
                onClick={startGame}
                className="group relative inline-flex items-center gap-3 bg-[#1C1917] text-white px-10 py-4 rounded-full font-semibold overflow-hidden transition-all hover:pr-12 active:scale-95"
              >
                <span>开始挑战</span>
                <ChevronRight className="absolute right-4 opacity-0 group-hover:opacity-100 transition-all" size={20} />
              </button>

              <div className="grid grid-cols-3 gap-4 pt-8">
                <div className="p-4 bg-stone-100 rounded-2xl text-center">
                  <div className="text-xl font-bold">2-8</div>
                  <div className="text-[10px] uppercase tracking-widest text-stone-500">动态网格</div>
                </div>
                <div className="p-4 bg-stone-100 rounded-2xl text-center">
                  <div className="text-xl font-bold">30s</div>
                  <div className="text-[10px] uppercase tracking-widest text-stone-500">初始时间</div>
                </div>
                <div className="p-4 bg-stone-100 rounded-2xl text-center">
                  <div className="text-xl font-bold">Combo</div>
                  <div className="text-[10px] uppercase tracking-widest text-stone-500">连击加分</div>
                </div>
              </div>
            </motion.div>
          )}

          {status === 'playing' && (
            <motion.div
              key="playing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              {/* Stats Bar */}
              <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-stone-200">
                <div className="flex items-center gap-4">
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase tracking-widest text-stone-400 font-bold">得分</span>
                    <span className="text-2xl font-mono font-bold leading-none">{score}</span>
                  </div>
                  <div className="h-8 w-[1px] bg-stone-100" />
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase tracking-widest text-stone-400 font-bold">关卡</span>
                    <span className="text-2xl font-mono font-bold leading-none">{level}</span>
                  </div>
                  {combo > 1 && (
                    <>
                      <div className="h-8 w-[1px] bg-stone-100" />
                      <motion.div 
                        initial={{ scale: 0.8 }}
                        animate={{ scale: 1 }}
                        className="flex flex-col"
                      >
                        <span className="text-[10px] uppercase tracking-widest text-emerald-500 font-bold">Combo</span>
                        <span className="text-2xl font-mono font-bold leading-none text-emerald-600">{combo}</span>
                      </motion.div>
                    </>
                  )}
                </div>

                <div className={`flex items-center gap-3 px-4 py-2 rounded-xl transition-colors ${timeLeft < 5 ? 'bg-red-100 text-red-600' : 'bg-stone-50 text-stone-600'}`}>
                  <Timer size={20} className={timeLeft < 5 ? 'animate-pulse' : ''} />
                  <span className="text-2xl font-mono font-bold">{timeLeft.toFixed(1)}s</span>
                </div>
              </div>

              {/* Game Grid */}
              <div 
                className="grid gap-1.5 aspect-square w-full max-w-[500px] mx-auto p-2 bg-white rounded-3xl shadow-xl border border-stone-200"
                style={{ gridTemplateColumns: `repeat(${gridSize}, 1fr)` }}
              >
                {Array.from({ length: gridSize * gridSize }).map((_, i) => (
                  <motion.button
                    key={`${level}-${i}`}
                    whileHover={{ scale: 0.98 }}
                    whileTap={{ scale: 0.95 }}
                    animate={wrongClickIndex === i ? { x: [-2, 2, -2, 2, 0] } : {}}
                    transition={{ duration: 0.2 }}
                    onClick={() => handleBlockClick(i)}
                    className={`w-full h-full rounded-md shadow-inner transition-all duration-200 ${wrongClickIndex === i ? 'ring-2 ring-red-400 ring-offset-2' : ''}`}
                    style={{ 
                      backgroundColor: i === diffIndex ? colorToCss(diffColor) : colorToCss(baseColor) 
                    }}
                  />
                ))}
              </div>

              <div className="flex items-center justify-center gap-2 text-stone-400 text-xs font-mono uppercase tracking-widest">
                <Info size={12} />
                <span>当前网格: {gridSize}x{gridSize}</span>
              </div>
            </motion.div>
          )}

          {status === 'finished' && (
            <motion.div
              key="finished"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-8"
            >
              <div className="bg-white p-8 rounded-3xl shadow-xl border border-stone-200 text-center overflow-hidden relative">
                <div className="absolute top-0 left-0 w-full h-2 bg-emerald-500" />
                
                <h2 className="text-4xl font-black italic tracking-tighter uppercase mb-2">挑战结束</h2>
                <p className="text-stone-400 font-mono text-xs uppercase tracking-widest mb-8">最终结算</p>

                <div className="grid grid-cols-3 gap-3 mb-8">
                  <div className="p-4 bg-stone-50 rounded-2xl border border-stone-100">
                    <div className="text-3xl font-black tracking-tighter text-emerald-600">{score}</div>
                    <div className="text-[8px] font-bold uppercase tracking-widest text-stone-400 mt-1">总得分</div>
                  </div>
                  <div className="p-4 bg-stone-50 rounded-2xl border border-stone-100">
                    <div className="text-3xl font-black tracking-tighter text-stone-800">{level}</div>
                    <div className="text-[8px] font-bold uppercase tracking-widest text-stone-400 mt-1">最高关卡</div>
                  </div>
                  <div className="p-4 bg-stone-50 rounded-2xl border border-stone-100">
                    <div className="text-3xl font-black tracking-tighter text-blue-600">{maxCombo}</div>
                    <div className="text-[8px] font-bold uppercase tracking-widest text-stone-400 mt-1">最高连击</div>
                  </div>
                </div>

                {/* Analysis */}
                <div className="text-left space-y-4 mb-8">
                  <div className="flex items-center gap-2 text-stone-800 font-bold uppercase text-xs tracking-widest">
                    <BarChart3 size={14} />
                    <span>敏感度分析报告</span>
                  </div>
                  <div className="bg-stone-50 p-4 rounded-xl border border-stone-100 text-sm leading-relaxed text-stone-600">
                    {score > 50 ? (
                      <p>您的色彩敏感度属于 <span className="text-emerald-600 font-bold">神级观察者</span>。您不仅能分辨极微小的明度差异，还能在复杂的网格中迅速定位。您的视觉处理速度和准确度令人惊叹。</p>
                    ) : score > 30 ? (
                      <p>您的色彩敏感度属于 <span className="text-emerald-600 font-bold">精英级</span>。您能分辨低至 1% 的色彩差异。这是大师级绘画和数字调色所需的关键技能。</p>
                    ) : score > 15 ? (
                      <p>您的色彩敏感度属于 <span className="text-blue-600 font-bold">专业级</span>。您对明度和色调有扎实的把握，能注意到大多数人忽略的细微变化。</p>
                    ) : (
                      <p>您的色彩敏感度属于 <span className="text-stone-800 font-bold">成长中</span>。继续练习！训练眼睛观察细微的色彩变化是艺术观察力的基石。</p>
                    )}
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={startGame}
                    className="flex-1 flex items-center justify-center gap-3 bg-[#1C1917] text-white py-4 rounded-2xl font-bold transition-all hover:bg-stone-800 active:scale-95"
                  >
                    <RotateCcw size={18} />
                    <span>再试一次</span>
                  </button>
                  <button
                    onClick={() => {
                      const text = `我在 Chroma Vision 色准挑战中获得了 ${score} 分！达到了第 ${level} 关。快来挑战你的色彩敏感度吧！`;
                      navigator.clipboard.writeText(text).then(() => {
                        alert('分数已复制到剪贴板！');
                      });
                    }}
                    className="px-6 flex items-center justify-center bg-stone-100 text-stone-800 py-4 rounded-2xl font-bold transition-all hover:bg-stone-200 active:scale-95"
                  >
                    分享
                  </button>
                </div>
              </div>

              {/* Visualization of the last few levels */}
              {history.length > 0 && (
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-stone-200">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-stone-400 mb-4">难度进阶可视化 (差异值越小越难)</h3>
                  <div className="flex items-end gap-1 h-20">
                    {history.slice(-30).map((h, i) => (
                      <div 
                        key={i} 
                        className="flex-1 bg-emerald-500 rounded-t-sm" 
                        style={{ height: `${Math.max(10, 100 - (h.diff * 5))}%`, minHeight: '4px' }}
                        title={`第 ${h.level} 关: ${h.diff.toFixed(2)} 差异`}
                      />
                    ))}
                  </div>
                  <div className="flex justify-between mt-2 text-[8px] font-mono text-stone-400 uppercase tracking-tighter">
                    <span>早期关卡</span>
                    <span>最近关卡</span>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="max-w-2xl mx-auto px-6 pb-12 text-center">
        <p className="text-[10px] font-mono text-stone-400 uppercase tracking-[0.2em]">
          专为敏锐的观察者设计 &copy; 2024
        </p>
      </footer>
    </div>
  );
}
