import React from 'react';

const About: React.FC = () => {
  return (
    <section className="pt-[100px] px-[30px] pb-[80px] md:pt-[120px] md:px-[80px]">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-[60px] md:gap-[100px] mb-[80px] md:mb-[120px] items-center">
        <div className="order-2 lg:order-1">
            <span className="block text-[11px] tracking-[4px] uppercase text-caramel mb-[20px] md:mb-[30px]">Our Story</span>
            <h2 className="text-[36px] md:text-[48px] font-light leading-[1.2] mb-[20px] md:mb-[30px]">
                Built by Students,<br/>
                <span className="font-serif italic text-caramel">For Students</span>
            </h2>
            <div className="text-sm md:text-base leading-[1.9] text-latte opacity-80">
                <p className="mb-5">We started Educulous AI in a cramped dorm room, fueled by coffee and frustration with outdated study tools.</p>
                <p>Today, we're helping millions of students learn smarter, not harder. Our AI understands lectures the way you do—and helps you master the material faster.</p>
            </div>
        </div>
        
        {/* Responsive Image Grid */}
        <div className="relative h-[350px] md:h-[500px] w-full max-w-[500px] mx-auto lg:mx-0 order-1 lg:order-2">
             <img 
                className="absolute top-0 left-0 w-[65%] md:w-[300px] h-[70%] md:h-[400px] object-cover z-[2] grayscale hover:grayscale-0 hover:scale-[1.02] transition-all duration-500 shadow-2xl" 
                src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=600" 
                alt="Team working" 
             />
             <img 
                className="absolute bottom-0 right-0 w-[55%] md:w-[250px] h-[60%] md:h-[320px] object-cover z-[1] border-[6px] md:border-[10px] border-dark-roast shadow-xl" 
                src="https://images.unsplash.com/photo-1531482615713-2afd69097998?w=500" 
                alt="Students studying" 
             />
        </div>
      </div>

      <div className="mb-[80px] md:mb-[120px]">
        <div className="flex justify-between items-end mb-[40px] md:mb-[60px]">
             <h3 className="text-3xl md:text-4xl font-light">What We <span className="font-serif italic text-caramel">Believe</span></h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-10">
            <div className="p-[30px] md:p-[50px_40px] transition-all duration-500 hover:-translate-y-2.5 bg-dark-roast border-b-[3px] border-caramel">
                <div className="text-4xl md:text-5xl mb-[20px] md:mb-[30px]">🎯</div>
                <h4 className="text-[20px] md:text-[22px] font-medium mb-[10px] md:mb-[15px] text-cream">Focus on Impact</h4>
                <p className="text-sm leading-[1.8] text-latte opacity-70">Every feature we build must measurably improve learning outcomes.</p>
            </div>
             <div className="p-[30px] md:p-[50px_40px] transition-all duration-500 hover:-translate-y-2.5 bg-transparent border border-[#c9a66b33]">
                <div className="text-4xl md:text-5xl mb-[20px] md:mb-[30px]">🌱</div>
                <h4 className="text-[20px] md:text-[22px] font-medium mb-[10px] md:mb-[15px] text-cream">Grow Together</h4>
                <p className="text-sm leading-[1.8] text-latte opacity-70">We learn from our users and evolve with their needs.</p>
            </div>
             <div className="p-[30px] md:p-[50px_40px] transition-all duration-500 hover:-translate-y-2.5 bg-gradient-to-br from-coffee to-dark-roast clip-price-team">
                <div className="text-4xl md:text-5xl mb-[20px] md:mb-[30px]">✨</div>
                <h4 className="text-[20px] md:text-[22px] font-medium mb-[10px] md:mb-[15px] text-cream">Simplicity First</h4>
                <p className="text-sm leading-[1.8] text-latte opacity-70">Complex AI, simple experience. Technology should empower, not overwhelm.</p>
            </div>
        </div>
      </div>

      <div>
         <h3 className="text-3xl md:text-4xl font-light mb-[40px] md:mb-[60px]">Meet the <span className="font-serif italic text-caramel">Team</span></h3>
         <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-[20px] md:gap-[30px]">
            {[
                { name: 'Alex Chen', role: 'CEO & Co-founder', img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400' },
                { name: 'Sarah Kim', role: 'CTO & Co-founder', img: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400' },
                { name: 'Marcus Rivera', role: 'Head of Design', img: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400' },
                { name: 'Emma Watson', role: 'AI Research Lead', img: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400' }
            ].map((member) => (
                <div key={member.name} className="relative overflow-hidden cursor-pointer group">
                    <img src={member.img} alt={member.name} className="w-full h-[300px] md:h-[350px] object-cover grayscale transition-all duration-500 group-hover:grayscale-0 group-hover:scale-105" />
                    <div className="py-[20px] md:py-[25px]">
                        <div className="text-lg font-medium mb-1.5">{member.name}</div>
                        <div className="text-xs tracking-[2px] uppercase text-caramel">{member.role}</div>
                    </div>
                </div>
            ))}
         </div>
      </div>
    </section>
  );
};

export default About;