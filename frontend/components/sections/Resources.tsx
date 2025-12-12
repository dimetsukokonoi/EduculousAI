import React, { useState } from 'react';

const Resources: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState('All');
  const categories = ['All', 'Guides', 'Tutorials', 'Case Studies', 'Tips'];

  return (
    <section className="pt-[120px] px-[30px] pb-[80px] md:px-[80px]">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-[30px] md:gap-[100px] mb-20 items-center">
            <h2 className="text-[56px] font-light">Study <span className="font-serif italic text-caramel">Resources</span></h2>
            <p className="text-base leading-[1.8] text-latte opacity-70">Tips, guides, and insights to help you get the most out of Educulous AI and ace your studies.</p>
        </div>

        <div className="flex gap-5 mb-[60px] flex-wrap">
            {categories.map(cat => (
                <button 
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`px-7 py-3 text-xs tracking-[2px] uppercase bg-transparent border transition-all duration-300 ${activeCategory === cat ? 'bg-caramel border-caramel text-espresso' : 'border-[#c9a66b33] text-latte hover:bg-caramel hover:border-caramel hover:text-espresso'}`}
                >
                    {cat}
                </button>
            ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr] gap-[30px]">
            <div className="md:row-span-2 bg-gradient-to-b from-coffee to-dark-roast p-[50px] flex flex-col justify-end min-h-[500px] relative overflow-hidden transition-transform duration-500 hover:-translate-y-2.5">
                <span className="inline-block text-[10px] tracking-[2px] uppercase text-espresso bg-caramel px-[15px] py-[5px] mb-5 w-fit">Featured Guide</span>
                <h3 className="text-[32px] font-medium mb-[15px] text-cream">The Ultimate Guide to AI-Powered Studying</h3>
                <p className="text-sm leading-[1.7] text-latte opacity-70">Learn how to leverage AI tools to cut your study time in half while improving retention.</p>
                <div className="flex gap-5 mt-[30px] text-xs text-mocha">
                    <span>15 min read</span>
                    <span>Updated Dec 2024</span>
                </div>
            </div>

             <div className="bg-dark-roast p-10 border border-[#c9a66b1a] transition-transform duration-500 hover:-translate-y-2.5">
                <span className="inline-block text-[10px] tracking-[2px] uppercase text-espresso bg-caramel px-[15px] py-[5px] mb-5 w-fit">Tutorial</span>
                <h3 className="text-2xl font-medium mb-[15px] text-cream">Getting Started with Flashcards</h3>
                <p className="text-sm leading-[1.7] text-latte opacity-70">A quick walkthrough of our flashcard generation system.</p>
            </div>

             <div className="bg-dark-roast p-10 border border-[#c9a66b1a] transition-transform duration-500 hover:-translate-y-2.5">
                <span className="inline-block text-[10px] tracking-[2px] uppercase text-espresso bg-caramel px-[15px] py-[5px] mb-5 w-fit">Case Study</span>
                <h3 className="text-2xl font-medium mb-[15px] text-cream">How Med Students Use Educulous AI</h3>
                <p className="text-sm leading-[1.7] text-latte opacity-70">Real stories from medical students who improved their grades.</p>
            </div>

            <div className="bg-dark-roast p-10 border border-[#c9a66b1a] transition-transform duration-500 hover:-translate-y-2.5">
                <span className="inline-block text-[10px] tracking-[2px] uppercase text-espresso bg-caramel px-[15px] py-[5px] mb-5 w-fit">Tips</span>
                <h3 className="text-2xl font-medium mb-[15px] text-cream">5 Study Hacks for Finals Week</h3>
                <p className="text-sm leading-[1.7] text-latte opacity-70">Quick tips to maximize your productivity during crunch time.</p>
            </div>

             <div className="bg-dark-roast p-10 border border-[#c9a66b1a] transition-transform duration-500 hover:-translate-y-2.5">
                <span className="inline-block text-[10px] tracking-[2px] uppercase text-espresso bg-caramel px-[15px] py-[5px] mb-5 w-fit">Guide</span>
                <h3 className="text-2xl font-medium mb-[15px] text-cream">Mastering the AI Tutor Chat</h3>
                <p className="text-sm leading-[1.7] text-latte opacity-70">Get better answers by asking better questions.</p>
            </div>
        </div>
    </section>
  );
};

export default Resources;