import React from 'react';
import { SectionId } from '../../types.ts';

interface HomeProps {
    setSection: (id: SectionId) => void;
    startApp: () => void;
}

const Home: React.FC<HomeProps> = ({ setSection, startApp }) => {
  return (
    <section className="min-h-screen flex items-center px-[30px] md:px-[80px]">
      <div className="max-w-[650px] relative z-10">
        <div className="inline-flex items-center gap-2.5 bg-[#c9a66b1a] border border-[#c9a66b4d] px-5 py-2 rounded-[30px] mb-[30px]">
          <div className="w-1.5 h-1.5 bg-[#4ade80] rounded-full animate-pulse"></div>
          <span className="text-[11px] tracking-[2px] uppercase text-caramel">Now Open • AI Study Café</span>
        </div>
        <h1 className="text-[48px] md:text-[clamp(48px,8vw,90px)] leading-none mb-[30px] font-light">
          Learn Smarter,<br />
          <span className="font-serif italic text-caramel">Not Harder</span>
        </h1>
        <p className="text-lg text-latte opacity-80 leading-[1.7] mb-[50px] max-w-[500px]">
          Transform lectures into notes, flashcards, and quizzes in seconds. 
          Your AI study companion that never sleeps.
        </p>
        <div className="flex gap-5 items-center">
          <button 
            onClick={startApp}
            className="clip-btn-primary bg-caramel text-espresso px-10 py-[18px] text-[13px] font-semibold tracking-[2px] uppercase transition-all duration-300 hover:bg-cream hover:-translate-y-1 hover:shadow-[0_20px_40px_rgba(201,166,107,0.3)]"
          >
            Student Login (Demo)
          </button>
          <button 
             onClick={() => setSection('features')}
             className="flex items-center gap-3 text-latte text-[13px] tracking-[1px] group transition-colors hover:text-caramel"
          >
            <div className="w-[50px] h-[50px] border border-mocha rounded-full p-[15px] flex items-center justify-center transition-all group-hover:border-caramel group-hover:bg-[#c9a66b1a]">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polygon points="5 3 19 12 5 21 5 3"/>
                </svg>
            </div>
            Explore Features
          </button>
        </div>
      </div>
      
      {/* Stats Card */}
      <div className="hidden xl:block absolute right-[10%] top-1/2 -translate-y-1/2 bg-[#2c1810cc] backdrop-blur-md border border-[#c9a66b33] p-10 w-[280px]">
        <div className="absolute top-[-1px] left-[30px] right-[30px] h-[2px] bg-gradient-to-r from-transparent via-caramel to-transparent"></div>
        {[
            { num: '2M+', label: 'Students Served' },
            { num: '50K', label: 'Lectures Processed' },
            { num: '4.9', label: 'Average Rating' }
        ].map((stat, i) => (
            <div key={i} className="mb-[30px] last:mb-0">
                <div className="text-4xl font-semibold text-caramel">{stat.num}</div>
                <div className="text-xs tracking-[2px] uppercase text-latte opacity-70 mt-1">{stat.label}</div>
            </div>
        ))}
      </div>
    </section>
  );
};

export default Home;