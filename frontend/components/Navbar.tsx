import React, { useEffect, useState } from 'react';
import { SectionId } from '../types.ts';

interface NavbarProps {
  activeSection: SectionId;
  setSection: (section: SectionId) => void;
}

const Navbar: React.FC<NavbarProps> = ({ activeSection, setSection }) => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const links: { id: SectionId; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'features', label: 'Features' },
    { id: 'pricing', label: 'Pricing' },
    { id: 'about', label: 'About' },
    { id: 'resources', label: 'Resources' },
    { id: 'contact', label: 'Contact' },
  ];

  return (
    <nav className={`fixed top-0 left-0 right-0 z-[1000] px-[30px] py-5 md:px-[50px] md:py-[25px] flex justify-between items-center transition-colors duration-500 ease-in-out ${scrolled ? 'bg-[#1a0f0a]/95 backdrop-blur-2xl' : 'bg-transparent'}`}>
      <div className="flex items-center gap-3 cursor-pointer" onClick={() => setSection('home')}>
        <div className="w-10 h-10 bg-gradient-to-br from-caramel to-coffee rounded-lg flex items-center justify-center text-lg">☕</div>
        <div className="text-[22px] font-semibold text-cream">Educulous<span className="text-caramel"> AI</span></div>
      </div>
      
      <ul className="hidden md:flex gap-[50px] list-none">
        {links.map((link) => (
          <li key={link.id}>
            <button
              onClick={() => setSection(link.id)}
              className={`relative text-[13px] tracking-[2px] uppercase cursor-pointer transition-colors duration-300 py-[5px] group ${activeSection === link.id ? 'text-caramel' : 'text-latte hover:text-caramel'}`}
            >
              {link.label}
              <span className={`absolute bottom-0 left-0 h-[1px] bg-caramel transition-all duration-300 ease-in-out ${activeSection === link.id ? 'w-full' : 'w-0 group-hover:w-full'}`}></span>
            </button>
          </li>
        ))}
      </ul>

      <button onClick={() => setSection('contact')} className="bg-transparent border border-caramel text-caramel px-7 py-3 text-xs tracking-[2px] uppercase cursor-pointer transition-all duration-300 hover:bg-caramel hover:text-espresso">
        Get Started
      </button>
    </nav>
  );
};

export default Navbar;