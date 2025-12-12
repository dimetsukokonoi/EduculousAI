import React, { useEffect, useState } from 'react';

interface LoaderProps {
  onComplete: () => void;
}

const Loader: React.FC<LoaderProps> = ({ onComplete }) => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onComplete, 800); // Wait for fade out
    }, 2000);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div 
      className={`fixed inset-0 bg-espresso z-[10000] flex flex-col items-center justify-center transition-all duration-1000 ease-in-out ${!visible ? 'opacity-0 invisible' : 'opacity-100 visible'}`}
    >
      <div className="loader-coffee w-[60px] h-[80px] border-4 border-caramel rounded-b-[30px] relative animate-pour">
        {/* Pseudo elements handled in index.html global style for cleaner React code given strict structure rules for pseudo-elements needing content: '' */}
      </div>
      <div className="mt-[30px] text-sm tracking-[4px] text-caramel uppercase">
        Brewing your experience...
      </div>
    </div>
  );
};

export default Loader;