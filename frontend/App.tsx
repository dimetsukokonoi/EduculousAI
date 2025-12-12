import React, { useState, useEffect } from 'react';
import { SectionId, AppState, Theme } from './types.ts';
import Loader from './components/Loader.tsx';
import RoomCanvas from './components/RoomCanvas.tsx';
import RoomIndicator from './components/RoomIndicator.tsx';
import Navbar from './components/Navbar.tsx';
import Footer from './components/Footer.tsx';
import SectionWrapper from './components/SectionWrapper.tsx';
import Home from './components/sections/Home.tsx';
import Features from './components/sections/Features.tsx';
import Pricing from './components/sections/Pricing.tsx';
import About from './components/sections/About.tsx';
import Resources from './components/sections/Resources.tsx';
import Contact from './components/sections/Contact.tsx';
import Onboarding from './components/platform/Onboarding.tsx';
import Dashboard from './components/platform/Dashboard.tsx';

const App: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [appState, setAppState] = useState<AppState>('landing');
  const [activeTheme, setActiveTheme] = useState<Theme>('atlas'); // Default theme
  
  // Landing Page State
  const [activeSection, setActiveSection] = useState<SectionId>('home');

  // Handle smooth scroll navigation
  const handleSectionChange = (id: SectionId) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Sync 3D camera
  useEffect(() => {
    if (loading || appState !== 'landing') return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveSection(entry.target.id as SectionId);
        }
      });
    }, { threshold: 0.5 });

    const sections: SectionId[] = ['home', 'features', 'pricing', 'about', 'resources', 'contact'];
    sections.forEach(id => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [loading, appState]);

  // Handler to switch to App Mode
  const startApp = () => {
    setAppState('auth');
    window.scrollTo(0, 0);
  };

  const completeOnboarding = (theme: Theme) => {
    setActiveTheme(theme);
    setAppState('dashboard');
  };

  return (
    <>
      {loading && <Loader onComplete={() => setLoading(false)} />}
      
      {!loading && (
        <>
          {/* LANDING PAGE MODE */}
          {appState === 'landing' && (
            <div className="text-cream font-sans">
              <RoomCanvas activeSection={activeSection} />
              <RoomIndicator activeSection={activeSection} />
              
              {/* Custom Navbar Prop to trigger App Mode */}
              <nav className="fixed top-0 left-0 right-0 z-[1000] px-[30px] py-5 md:px-[50px] md:py-[25px] flex justify-between items-center bg-[#1a0f0a]/90 backdrop-blur-md">
                 <div className="flex items-center gap-3 cursor-pointer" onClick={() => handleSectionChange('home')}>
                    <div className="w-10 h-10 bg-gradient-to-br from-caramel to-coffee rounded-lg flex items-center justify-center text-lg">☕</div>
                    <div className="text-[22px] font-semibold text-cream">Educulous<span className="text-caramel"> AI</span></div>
                 </div>
                 <button onClick={startApp} className="bg-transparent border border-caramel text-caramel px-7 py-3 text-xs tracking-[2px] uppercase cursor-pointer transition-all duration-300 hover:bg-caramel hover:text-espresso">
                    Student Login
                 </button>
              </nav>

              <div className="relative z-10 pt-20">
                <SectionWrapper id="home"><Home setSection={handleSectionChange} startApp={startApp} /></SectionWrapper>
                <SectionWrapper id="features"><Features /></SectionWrapper>
                <SectionWrapper id="pricing"><Pricing /></SectionWrapper>
                <SectionWrapper id="about"><About /></SectionWrapper>
                <SectionWrapper id="resources"><Resources /></SectionWrapper>
                <SectionWrapper id="contact"><Contact /></SectionWrapper>
                <Footer />
              </div>
            </div>
          )}

          {/* APP MODES */}
          {(appState === 'auth' || appState === 'quiz' || appState === 'persona-reveal') && (
             <Onboarding onComplete={completeOnboarding} />
          )}

          {appState === 'dashboard' && (
             <Dashboard theme={activeTheme} />
          )}
        </>
      )}
    </>
  );
};

export default App;