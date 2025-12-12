import React from 'react';

const Footer: React.FC = () => {
  return (
    <footer className="bg-espresso border-t border-[#c9a66b1a] p-[60px_80px] relative z-[100]">
      <div className="flex flex-col md:flex-row justify-between items-center gap-5 text-center md:text-left">
        <div className="text-[13px] text-mocha">© 2024 Educulous AI — Crafted with ☕</div>
        <div className="flex gap-10">
          {['Privacy', 'Terms', 'Twitter', 'Discord'].map(link => (
             <a key={link} href="#" className="text-xs text-latte no-underline tracking-[1px] transition-colors hover:text-caramel">{link}</a>
          ))}
        </div>
      </div>
    </footer>
  );
};

export default Footer;