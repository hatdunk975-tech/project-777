/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Gamepad2, 
  ShoppingBag, 
  Users, 
  Trophy, 
  Sword, 
  Bomb, 
  Zap, 
  Shield, 
  Heart, 
  ChevronRight,
  Coins,
  Settings,
  Play,
  Home as HomeIcon,
  Crosshair,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---
type Screen = 'home' | 'market' | 'teams' | 'game' | 'gameover';

interface Weapon {
  id: string;
  name: string;
  description: string;
  price: number;
  damage: number;
  fireRate: number; // ms between shots
  icon: React.ReactNode;
  color: string;
}

interface Entity {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  team: 'blue' | 'red';
}

interface Projectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  team: 'blue' | 'red';
}

// --- Constants ---
const WEAPONS: Weapon[] = [
  { 
    id: 'pichoq', 
    name: 'PICHOQ', 
    description: 'Yaqin masofadan kuchli zarba', 
    price: 0, 
    damage: 30,
    fireRate: 600,
    icon: <Sword className="w-6 h-6" />,
    color: 'text-blue-400'
  },
  { 
    id: 'ak47', 
    name: 'AK-47', 
    description: 'Tez o\'q otish (O\'rta zarar)', 
    price: 300, 
    damage: 15,
    fireRate: 150,
    icon: <Crosshair className="w-6 h-6" />,
    color: 'text-orange-400'
  },
  { 
    id: 'bomba', 
    name: 'BOMBA', 
    description: 'Katta portlash (Daxshatli zarar)', 
    price: 1000, 
    damage: 60,
    fireRate: 1200,
    icon: <Bomb className="w-6 h-6" />,
    color: 'text-red-500'
  },
];

const POWERUPS = [
  { name: 'Tezlik', icon: <Zap className="w-5 h-5" />, color: 'bg-yellow-500' },
  { name: 'Qalqon', icon: <Shield className="w-5 h-5" />, color: 'bg-blue-500' },
  { name: 'Triple Shot', icon: <Zap className="w-5 h-5" />, color: 'bg-purple-500' },
  { name: 'Jon', icon: <Heart className="w-5 h-5" />, color: 'bg-red-500' },
];

// --- Components ---

const NeonButton = ({ children, onClick, className = "", variant = "primary" }: { 
  children: React.ReactNode, 
  onClick?: () => void, 
  className?: string,
  variant?: "primary" | "secondary" | "danger"
}) => {
  const colors = {
    primary: "border-cyan-500 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.5)]",
    secondary: "border-purple-500 text-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.5)]",
    danger: "border-red-500 text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.5)]"
  };

  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`px-6 py-3 border-2 rounded-xl font-bold uppercase tracking-widest transition-all ${colors[variant]} ${className}`}
    >
      {children}
    </motion.button>
  );
};

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [gameMode, setGameMode] = useState<'bot' | 'pvp'>('bot');
  const [coins, setCoins] = useState(100); // Start with some coins for testing
  const [inventory, setInventory] = useState<string[]>(['pichoq']);
  const [activeWeapon, setActiveWeapon] = useState<Weapon>(WEAPONS[0]);
  
  // Game State
  const [player, setPlayer] = useState<Entity>({ x: 50, y: 80, hp: 100, maxHp: 100, team: 'blue' });
  const [bot, setBot] = useState<Entity>({ x: 50, y: 20, hp: 100, maxHp: 100, team: 'red' });
  const [projectiles, setProjectiles] = useState<Projectile[]>([]);
  const [score, setScore] = useState(0);
  const [botScore, setBotScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [isGameOver, setIsGameOver] = useState(false);

  const arenaRef = useRef<HTMLDivElement>(null);
  const lastShotTime = useRef(0);
  const botLastShotTime = useRef(0);

  const startGame = (mode: 'bot' | 'pvp' = 'bot') => {
    setGameMode(mode);
    setPlayer({ x: 50, y: 80, hp: 100, maxHp: 100, team: 'blue' });
    setBot({ x: 50, y: 20, hp: 100, maxHp: 100, team: 'red' });
    setProjectiles([]);
    setScore(0);
    setBotScore(0);
    setTimeLeft(60);
    setIsGameOver(false);
    setScreen('game');
  };

  const shoot = useCallback((from: Entity, target: Entity) => {
    const now = Date.now();
    const rate = from.team === 'blue' ? activeWeapon.fireRate : 1000;
    const lastTime = from.team === 'blue' ? lastShotTime : botLastShotTime;

    if (now - lastTime.current > rate) {
      const dx = target.x - from.x;
      const dy = target.y - from.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const vx = (dx / dist) * 5;
      const vy = (dy / dist) * 5;

      setProjectiles(prev => [...prev, {
        id: now + Math.random(),
        x: from.x,
        y: from.y,
        vx,
        vy,
        team: from.team
      }]);
      lastTime.current = now;
    }
  }, [activeWeapon]);

  // Game Loop
  useEffect(() => {
    if (screen !== 'game' || isGameOver) return;

    const interval = setInterval(() => {
      // Update Projectiles
      setProjectiles(prev => {
        const next = prev.map(p => ({ ...p, x: p.x + p.vx, y: p.y + p.vy }))
          .filter(p => p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100);
        
        // Collision Detection
        next.forEach(p => {
          if (p.team === 'blue') {
            const dist = Math.sqrt(Math.pow(p.x - bot.x, 2) + Math.pow(p.y - bot.y, 2));
            if (dist < 8) {
              setBot(b => ({ ...b, hp: Math.max(0, b.hp - activeWeapon.damage) }));
              setScore(s => s + 10);
              p.x = -1000; // Mark for removal
            }
          } else {
            const dist = Math.sqrt(Math.pow(p.x - player.x, 2) + Math.pow(p.y - player.y, 2));
            if (dist < 8) {
              setPlayer(pl => ({ ...pl, hp: Math.max(0, pl.hp - 10) }));
              setBotScore(s => s + 10);
              p.x = -1000; // Mark for removal
            }
          }
        });

        return next.filter(p => p.x !== -1000);
      });

      // Bot AI & Shooting (Only if in bot mode)
      if (gameMode === 'bot') {
        setBot(b => {
          const dx = player.x - b.x;
          const dy = player.y - b.y;
          
          // Random jitter to make it feel more "alive"
          const jitterX = (Math.random() - 0.5) * 2;
          const jitterY = (Math.random() - 0.5) * 1;

          const moveX = b.x + (dx > 0 ? 0.8 : -0.8) + jitterX;
          const moveY = b.y + (dy > 0 ? 0.3 : -0.3) + jitterY;
          
          // Keep bot in upper half
          return { 
            ...b, 
            x: Math.max(10, Math.min(90, moveX)), 
            y: Math.max(10, Math.min(40, moveY)) 
          };
        });
        
        const botNow = Date.now();
        if (botNow - botLastShotTime.current > 1000) {
          shoot(bot, player);
        }
      }

      // Check Win/Loss
      if (player.hp <= 0 || bot.hp <= 0) {
        setIsGameOver(true);
        setTimeout(() => setScreen('gameover'), 1000);
      }
    }, 50);

    const timer = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          setIsGameOver(true);
          setTimeout(() => setScreen('gameover'), 500);
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => {
      clearInterval(interval);
      clearInterval(timer);
    };
  }, [screen, isGameOver, player.x, player.y, bot.x, bot.y, activeWeapon, bot, player.hp, bot.hp, shoot]);

  const movePlayer = (dx: number, dy: number, team: 'blue' | 'red' = 'blue') => {
    if (team === 'blue') {
      setPlayer(p => ({
        ...p,
        x: Math.max(5, Math.min(95, p.x + dx)),
        y: Math.max(50, Math.min(95, p.y + dy))
      }));
    } else {
      setBot(p => ({
        ...p,
        x: Math.max(5, Math.min(95, p.x + dx)),
        y: Math.max(5, Math.min(45, p.y + dy))
      }));
    }
  };

  // Continuous movement support
  const moveInterval = useRef<NodeJS.Timeout | null>(null);
  const startMoving = (dx: number, dy: number, team: 'blue' | 'red' = 'blue') => {
    if (moveInterval.current) clearInterval(moveInterval.current);
    movePlayer(dx, dy, team);
    moveInterval.current = setInterval(() => movePlayer(dx, dy, team), 50);
  };
  const stopMoving = () => {
    if (moveInterval.current) {
      clearInterval(moveInterval.current);
      moveInterval.current = null;
    }
  };

  const buyWeapon = (w: Weapon) => {
    if (coins >= w.price && !inventory.includes(w.id)) {
      setCoins(c => c - w.price);
      setInventory(prev => [...prev, w.id]);
      setActiveWeapon(w);
    } else if (inventory.includes(w.id)) {
      setActiveWeapon(w);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-cyan-500/30 overflow-hidden flex flex-col items-center justify-center">
      {/* Background Glows */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-500/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-red-500/10 blur-[120px] rounded-full" />
      </div>

      {/* Main Container (Mobile Frame) */}
      <div className="w-full max-w-md h-screen relative flex flex-col bg-black/40 backdrop-blur-sm border-x border-white/5 shadow-2xl">
        
        {/* Header */}
        <header className="p-6 flex justify-between items-center border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center shadow-[0_0_10px_rgba(59,130,246,0.8)]">
              <Gamepad2 className="text-white w-5 h-5" />
            </div>
            <h1 className="font-black italic text-xl tracking-tighter">PROJECT-777</h1>
          </div>
          <div className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-full border border-white/10">
            <Coins className="w-4 h-4 text-yellow-400" />
            <span className="font-mono font-bold">{coins}</span>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto p-4 relative">
          <AnimatePresence mode="wait">
            {screen === 'home' && (
              <motion.div
                key="home"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8 py-4"
              >
                <div className="text-center space-y-2">
                  <h2 className="text-4xl font-black uppercase tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-red-500">
                    NEON ARENA
                  </h2>
                  <p className="text-white/50 text-sm font-medium italic">Kiber Jamoalar Urushi</p>
                </div>

                <div className="grid gap-4">
                  <div 
                    onClick={() => startGame('bot')}
                    className="group relative overflow-hidden rounded-2xl border border-blue-500/30 bg-blue-500/5 p-6 cursor-pointer transition-all hover:border-blue-500/60"
                  >
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                      <Users className="w-24 h-24 text-blue-500" />
                    </div>
                    <h3 className="text-xl font-bold mb-1 text-blue-400">KO'K JAMOA</h3>
                    <p className="text-white/40 text-sm">Botga qarshi jangni boshlang</p>
                    <div className="mt-4 flex items-center text-blue-400 text-sm font-bold gap-1">
                      BOSHLASH <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>

                  <div 
                    onClick={() => startGame('pvp')}
                    className="group relative overflow-hidden rounded-2xl border border-red-500/30 bg-red-500/5 p-6 cursor-pointer transition-all hover:border-red-500/60"
                  >
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                      <Users className="w-24 h-24 text-red-500" />
                    </div>
                    <h3 className="text-xl font-bold mb-1 text-red-400">2 KISHILIK JANG</h3>
                    <p className="text-white/40 text-sm">Do'stingiz bilan birga o'ynang</p>
                    <div className="mt-4 flex items-center text-red-400 text-sm font-bold gap-1">
                      BOSHLASH <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <ShoppingBag className="w-4 h-4 text-cyan-400" />
                      <h4 className="text-xs font-bold uppercase tracking-widest">Sizning Qurolingiz</h4>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 bg-black/40 rounded-xl flex items-center justify-center border border-white/10 ${activeWeapon.color}`}>
                        {activeWeapon.icon}
                      </div>
                      <div>
                        <p className="font-bold text-sm">{activeWeapon.name}</p>
                        <p className="text-[10px] text-white/40">{activeWeapon.description}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-4">
                  <div className="flex items-center gap-2 mb-4">
                    <Trophy className="w-5 h-5 text-yellow-500" />
                    <h3 className="font-bold uppercase tracking-wider text-sm">Neon Teams</h3>
                  </div>
                  <div className="grid grid-cols-4 gap-3">
                    {POWERUPS.map((p) => (
                      <div key={p.name} className="flex flex-col items-center gap-2">
                        <div className={`w-12 h-12 ${p.color} rounded-xl flex items-center justify-center shadow-lg`}>
                          {p.icon}
                        </div>
                        <span className="text-[10px] uppercase font-bold text-white/40">{p.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {screen === 'market' && (
              <motion.div
                key="market"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-3xl font-black italic uppercase">MARKET</h2>
                  <ShoppingBag className="text-cyan-400" />
                </div>

                <div className="space-y-4">
                  {WEAPONS.map((w) => {
                    const isOwned = inventory.includes(w.id);
                    const isActive = activeWeapon.id === w.id;
                    return (
                      <div key={w.id} className={`bg-white/5 border rounded-2xl p-4 flex items-center gap-4 group transition-colors ${isActive ? 'border-cyan-500/50 bg-cyan-500/5' : 'border-white/10'}`}>
                        <div className={`w-16 h-16 bg-black/40 rounded-xl flex items-center justify-center ${w.color} border border-white/5`}>
                          {w.icon}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-bold text-lg">{w.name}</h3>
                          <p className="text-xs text-white/40 mb-1">{w.description}</p>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded uppercase font-bold text-white/60">
                              Zarar: {w.damage}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          {!isOwned && (
                            <div className="flex items-center gap-1 text-yellow-400 font-bold mb-2 justify-end">
                              <Coins className="w-3 h-3" />
                              <span>{w.price}</span>
                            </div>
                          )}
                          <button 
                            onClick={() => buyWeapon(w)}
                            disabled={!isOwned && coins < w.price}
                            className={`px-4 py-1.5 rounded-lg text-xs font-black uppercase transition-all ${
                              isActive 
                              ? "bg-cyan-500 text-black" 
                              : isOwned 
                                ? "bg-white/20 text-white hover:bg-white/30"
                                : coins >= w.price 
                                  ? "bg-yellow-500 text-black hover:bg-yellow-400" 
                                  : "bg-white/5 text-white/20 cursor-not-allowed"
                            }`}
                          >
                            {isActive ? 'TANLANGAN' : isOwned ? 'TANLASH' : 'SOTIB OLISH'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {screen === 'game' && (
              <motion.div
                key="game"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.1 }}
                className="h-full flex flex-col"
              >
                <div className="flex justify-between items-center mb-2 px-2">
                  <div className="flex flex-col">
                    <div className="flex justify-between items-end mb-1">
                      <span className="text-[10px] uppercase text-blue-400 font-bold">Siz</span>
                      <span className="text-[10px] font-mono text-blue-300">{score}</span>
                    </div>
                    <div className="w-24 h-2 bg-white/10 rounded-full overflow-hidden border border-blue-500/30">
                      <div className="h-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)] transition-all" style={{ width: `${player.hp}%` }} />
                    </div>
                  </div>
                  <div className="flex flex-col items-center">
                    <span className="text-xl font-mono font-bold text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]">{timeLeft}s</span>
                  </div>
                  <div className="flex flex-col items-end">
                    <div className="flex justify-between items-end mb-1 w-full">
                      <span className="text-[10px] font-mono text-red-300">{botScore}</span>
                      <span className="text-[10px] uppercase text-red-400 font-bold">Bot</span>
                    </div>
                    <div className="w-24 h-2 bg-white/10 rounded-full overflow-hidden border border-red-500/30">
                      <div className="h-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)] transition-all" style={{ width: `${bot.hp}%` }} />
                    </div>
                  </div>
                </div>

                {/* Arena */}
                <div 
                  ref={arenaRef}
                  className="flex-1 bg-black/60 rounded-3xl border-2 border-white/10 relative overflow-hidden"
                >
                  {/* Grid Background */}
                  <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle, #ffffff 1px, transparent 1px)', backgroundSize: '20px 20px' }} />

                  {/* Player */}
                  <motion.div 
                    className="absolute w-8 h-8 -ml-4 -mt-4 flex items-center justify-center"
                    style={{ left: `${player.x}%`, top: `${player.y}%` }}
                  >
                    <div className="w-full h-full bg-blue-500 rounded-lg shadow-[0_0_15px_rgba(59,130,246,0.8)] border-2 border-white/20" />
                    <div className="absolute -top-6 text-[8px] font-bold uppercase text-blue-400">Siz</div>
                  </motion.div>

                  {/* Bot */}
                  <motion.div 
                    className="absolute w-8 h-8 -ml-4 -mt-4 flex items-center justify-center"
                    style={{ left: `${bot.x}%`, top: `${bot.y}%` }}
                  >
                    <div className="w-full h-full bg-red-500 rounded-lg shadow-[0_0_15px_rgba(239,68,68,0.8)] border-2 border-white/20" />
                    <div className="absolute -top-6 text-[8px] font-bold uppercase text-red-400">Bot</div>
                  </motion.div>

                  {/* Projectiles */}
                  {projectiles.map(p => (
                    <div 
                      key={p.id}
                      className={`absolute w-2 h-2 -ml-1 -mt-1 rounded-full shadow-lg ${p.team === 'blue' ? 'bg-cyan-400 shadow-cyan-500/50' : 'bg-red-400 shadow-red-500/50'}`}
                      style={{ left: `${p.x}%`, top: `${p.y}%` }}
                    />
                  ))}

                  {/* Controls Overlay */}
                  <div className="absolute inset-0 pointer-events-none">
                    {/* Player 2 Controls (Top) - Only in PvP */}
                    {gameMode === 'pvp' && (
                      <div className="absolute top-4 inset-x-4 flex justify-between items-start pointer-events-none rotate-180">
                        <div className="grid grid-cols-3 gap-2 pointer-events-auto">
                          <div />
                          <button 
                            onTouchStart={() => startMoving(0, -3, 'red')} 
                            onTouchEnd={stopMoving}
                            onMouseDown={() => startMoving(0, -3, 'red')}
                            onMouseUp={stopMoving}
                            className="w-10 h-10 bg-red-500/20 border border-red-500/40 rounded-xl flex items-center justify-center active:bg-red-500/40 transition-colors"
                          >
                            <ArrowUp size={20} className="text-red-400" />
                          </button>
                          <div />
                          <button 
                            onTouchStart={() => startMoving(-3, 0, 'red')} 
                            onTouchEnd={stopMoving}
                            onMouseDown={() => startMoving(-3, 0, 'red')}
                            onMouseUp={stopMoving}
                            className="w-10 h-10 bg-red-500/20 border border-red-500/40 rounded-xl flex items-center justify-center active:bg-red-500/40 transition-colors"
                          >
                            <ArrowLeft size={20} className="text-red-400" />
                          </button>
                          <button 
                            onTouchStart={() => startMoving(0, 3, 'red')} 
                            onTouchEnd={stopMoving}
                            onMouseDown={() => startMoving(0, 3, 'red')}
                            onMouseUp={stopMoving}
                            className="w-10 h-10 bg-red-500/20 border border-red-500/40 rounded-xl flex items-center justify-center active:bg-red-500/40 transition-colors"
                          >
                            <ArrowDown size={20} className="text-red-400" />
                          </button>
                          <button 
                            onTouchStart={() => startMoving(3, 0, 'red')} 
                            onTouchEnd={stopMoving}
                            onMouseDown={() => startMoving(3, 0, 'red')}
                            onMouseUp={stopMoving}
                            className="w-10 h-10 bg-red-500/20 border border-red-500/40 rounded-xl flex items-center justify-center active:bg-red-500/40 transition-colors"
                          >
                            <ArrowRight size={20} className="text-red-400" />
                          </button>
                        </div>
                        
                        <div className="pointer-events-auto">
                          <button 
                            onTouchStart={() => shoot(bot, player)}
                            onMouseDown={() => shoot(bot, player)}
                            className="w-14 h-14 bg-blue-500/20 border-2 border-blue-500 rounded-full flex items-center justify-center active:scale-90 transition-transform shadow-[0_0_15px_rgba(59,130,246,0.4)]"
                          >
                            <Crosshair size={24} className="text-blue-500" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Player 1 Controls (Bottom) */}
                    <div className="absolute bottom-4 left-4 grid grid-cols-3 gap-2 pointer-events-auto">
                      <div />
                      <button 
                        onTouchStart={() => startMoving(0, -3)} 
                        onTouchEnd={stopMoving}
                        onMouseDown={() => startMoving(0, -3)}
                        onMouseUp={stopMoving}
                        className="w-12 h-12 bg-blue-500/20 border border-blue-500/40 rounded-xl flex items-center justify-center active:bg-blue-500/40 transition-colors"
                      >
                        <ArrowUp size={24} className="text-blue-400" />
                      </button>
                      <div />
                      <button 
                        onTouchStart={() => startMoving(-3, 0)} 
                        onTouchEnd={stopMoving}
                        onMouseDown={() => startMoving(-3, 0)}
                        onMouseUp={stopMoving}
                        className="w-12 h-12 bg-blue-500/20 border border-blue-500/40 rounded-xl flex items-center justify-center active:bg-blue-500/40 transition-colors"
                      >
                        <ArrowLeft size={24} className="text-blue-400" />
                      </button>
                      <button 
                        onTouchStart={() => startMoving(0, 3)} 
                        onTouchEnd={stopMoving}
                        onMouseDown={() => startMoving(0, 3)}
                        onMouseUp={stopMoving}
                        className="w-12 h-12 bg-blue-500/20 border border-blue-500/40 rounded-xl flex items-center justify-center active:bg-blue-500/40 transition-colors"
                      >
                        <ArrowDown size={24} className="text-blue-400" />
                      </button>
                      <button 
                        onTouchStart={() => startMoving(3, 0)} 
                        onTouchEnd={stopMoving}
                        onMouseDown={() => startMoving(3, 0)}
                        onMouseUp={stopMoving}
                        className="w-12 h-12 bg-blue-500/20 border border-blue-500/40 rounded-xl flex items-center justify-center active:bg-blue-500/40 transition-colors"
                      >
                        <ArrowRight size={24} className="text-blue-400" />
                      </button>
                    </div>
                    
                    <div className="absolute bottom-4 right-4 pointer-events-auto">
                      <button 
                        onTouchStart={() => shoot(player, bot)}
                        onMouseDown={() => shoot(player, bot)}
                        className="w-20 h-20 bg-red-500/20 border-2 border-red-500 rounded-full flex items-center justify-center active:scale-90 transition-transform shadow-[0_0_20px_rgba(239,68,68,0.4)]"
                      >
                        <Crosshair size={32} className="text-red-500" />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {screen === 'gameover' && (
              <motion.div
                key="gameover"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="h-full flex flex-col items-center justify-center text-center space-y-8"
              >
                <div className="space-y-2">
                  <h2 className={`text-5xl font-black italic tracking-tighter drop-shadow-lg ${player.hp > bot.hp ? 'text-blue-400' : 'text-red-500'}`}>
                    {player.hp > bot.hp ? 'G\'ALABA!' : 'MAG\'LUBIYAT!'}
                  </h2>
                  <p className="text-white/40 uppercase tracking-widest text-sm">
                    {player.hp > bot.hp ? 'Botni yo\'q qildingiz!' : 'Bot sizdan kuchli chiqdi!'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 w-full">
                  <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                    <p className="text-white/40 text-[10px] uppercase mb-1">Ball</p>
                    <p className="text-2xl font-mono font-bold text-blue-400">{score}</p>
                  </div>
                  <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                    <p className="text-white/40 text-[10px] uppercase mb-1">Mukofot</p>
                    <p className="text-2xl font-mono font-bold text-yellow-400">+{Math.floor(score/10)} 🪙</p>
                  </div>
                </div>

                <div className="flex flex-col gap-4 w-full">
                  <NeonButton onClick={() => {
                    setCoins(c => c + Math.floor(score/10));
                    startGame();
                  }}>
                    QAYTA JANG
                  </NeonButton>
                  <button 
                    onClick={() => {
                      setCoins(c => c + Math.floor(score/10));
                      setScreen('home');
                    }}
                    className="text-white/40 font-bold uppercase tracking-widest text-xs hover:text-white transition-colors"
                  >
                    ASOSIY MENYU
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Navigation Bar */}
        <nav className="p-4 bg-black/60 border-t border-white/10 flex justify-around items-center">
          <NavButton 
            active={screen === 'home'} 
            icon={<HomeIcon />} 
            label="Asosiy" 
            onClick={() => setScreen('home')} 
          />
          <NavButton 
            active={screen === 'market'} 
            icon={<ShoppingBag />} 
            label="Market" 
            onClick={() => setScreen('market')} 
          />
          <NavButton 
            active={screen === 'game'} 
            icon={<Play />} 
            label="Jang" 
            onClick={() => startGame()} 
          />
          <NavButton 
            active={false} 
            icon={<Settings />} 
            label="Sozlamalar" 
            onClick={() => {}} 
          />
        </nav>

        {/* Scanline Effect */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.03] bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]" />
      </div>
    </div>
  );
}

function NavButton({ active, icon, label, onClick }: { 
  active: boolean, 
  icon: React.ReactNode, 
  label: string,
  onClick: () => void 
}) {
  return (
    <button 
      onClick={onClick}
      className={`flex flex-col items-center gap-1 transition-all ${active ? 'text-blue-400' : 'text-white/40 hover:text-white/60'}`}
    >
      <div className={`p-2 rounded-xl transition-all ${active ? 'bg-blue-500/10' : ''}`}>
        {React.cloneElement(icon as React.ReactElement, { size: 20 })}
      </div>
      <span className="text-[10px] font-bold uppercase tracking-tighter">{label}</span>
    </button>
  );
}
