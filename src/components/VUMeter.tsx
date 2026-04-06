import { useEffect, useState } from 'react';
import { motion } from 'motion/react';

export function VUMeter({ label }: { label: string }) {
  const [level, setLevel] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      // Simulate VU meter movement
      setLevel(Math.random() * 100);
    }, 150);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col items-center bg-[#1a1a1a] border-2 border-[#333] rounded p-2 shadow-inner w-24">
      <div className="text-[8px] text-green-500 font-mono uppercase tracking-widest mb-1">{label}</div>
      <div className="w-full h-1 bg-black rounded-full overflow-hidden relative">
        <motion.div
          className="absolute top-0 left-0 h-full bg-gradient-to-r from-green-500 via-yellow-500 to-red-500"
          animate={{ width: `${level}%` }}
          transition={{ type: 'tween', ease: 'linear', duration: 0.15 }}
        />
      </div>
    </div>
  );
}
