import React from 'react';

const Pricing: React.FC = () => {
  return (
    <section className="min-h-screen pt-[120px] px-[30px] pb-[80px] md:px-[80px]">
      <div className="text-center mb-20">
        <span className="inline-block text-[11px] tracking-[4px] uppercase text-caramel mb-5 px-[25px] py-2.5 border border-[#c9a66b4d]">Simple Pricing</span>
        <h2 className="text-[56px] font-light mb-5">Choose Your <span className="font-serif italic text-caramel">Blend</span></h2>
        <p className="text-base text-latte opacity-70">No hidden fees. Cancel anytime.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_1.2fr_1fr] gap-[30px] max-w-[1200px] mx-auto items-center">
        {/* Starter */}
        <div className="bg-dark-roast border border-[#c9a66b1a] p-[40px_50px] relative transition-transform duration-500 hover:-translate-y-2.5">
            <div className="text-sm tracking-[3px] uppercase text-caramel mb-5">Starter</div>
            <div className="flex items-baseline gap-[5px] mb-2.5">
                <span className="text-2xl text-latte">$</span>
                <span className="text-[64px] font-semibold text-cream leading-none">0</span>
                <span className="text-sm text-mocha">/mo</span>
            </div>
            <p className="text-sm text-latte opacity-70 mb-10 pb-[30px] border-b border-[#c9a66b1a]">Perfect for trying out the experience.</p>
            <ul className="mb-10 list-none">
                {['3 uploads per month', 'Basic summaries', 'Limited flashcards', 'Community support'].map(item => (
                    <li key={item} className="flex items-center gap-[15px] py-3 text-sm text-latte border-b border-[#c9a66b0d] last:border-0">
                        <span className="w-5 h-5 bg-[#4ade801a] rounded-full flex items-center justify-center text-[#4ade80] text-[10px]">✓</span>
                        {item}
                    </li>
                ))}
            </ul>
            <button className="w-full py-[18px] text-xs font-semibold tracking-[2px] uppercase bg-transparent border border-caramel text-caramel hover:bg-caramel hover:text-espresso transition-all duration-300">Start Free</button>
        </div>

        {/* Pro */}
        <div className="bg-gradient-to-b from-coffee to-dark-roast border-[2px] border-caramel p-[70px_50px] relative z-10 transition-transform duration-500 hover:-translate-y-2.5">
             <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-caramel text-espresso text-[10px] font-semibold tracking-[2px] px-5 py-1.5">MOST POPULAR</div>
            <div className="text-sm tracking-[3px] uppercase text-caramel mb-5">Pro</div>
            <div className="flex items-baseline gap-[5px] mb-2.5">
                <span className="text-2xl text-latte">$</span>
                <span className="text-[64px] font-semibold text-cream leading-none">9</span>
                <span className="text-sm text-mocha">/mo</span>
            </div>
            <p className="text-sm text-latte opacity-70 mb-10 pb-[30px] border-b border-[#c9a66b1a]">For serious students who want to excel.</p>
             <ul className="mb-10 list-none">
                {['Unlimited uploads', 'Advanced AI summaries', 'Unlimited flashcards', 'AI tutor chat', 'Quiz generation', 'Priority support'].map(item => (
                    <li key={item} className="flex items-center gap-[15px] py-3 text-sm text-latte border-b border-[#c9a66b0d] last:border-0">
                        <span className="w-5 h-5 bg-[#4ade801a] rounded-full flex items-center justify-center text-[#4ade80] text-[10px]">✓</span>
                        {item}
                    </li>
                ))}
            </ul>
            <button className="w-full py-[18px] text-xs font-semibold tracking-[2px] uppercase bg-caramel border-none text-espresso hover:bg-cream hover:shadow-[0_15px_40px_rgba(201,166,107,0.3)] transition-all duration-300">Get Pro</button>
        </div>

        {/* Team */}
        <div className="bg-transparent border border-[#c9a66b33] p-[40px_50px] relative transition-transform duration-500 hover:-translate-y-2.5 clip-price-team">
            <div className="text-sm tracking-[3px] uppercase text-caramel mb-5">Team</div>
            <div className="flex items-baseline gap-[5px] mb-2.5">
                <span className="text-2xl text-latte">$</span>
                <span className="text-[64px] font-semibold text-cream leading-none">29</span>
                <span className="text-sm text-mocha">/mo</span>
            </div>
            <p className="text-sm text-latte opacity-70 mb-10 pb-[30px] border-b border-[#c9a66b1a]">For study groups and institutions.</p>
             <ul className="mb-10 list-none">
                {['Everything in Pro', 'Up to 10 members', 'Shared workspaces', 'Admin dashboard'].map(item => (
                    <li key={item} className="flex items-center gap-[15px] py-3 text-sm text-latte border-b border-[#c9a66b0d] last:border-0">
                        <span className="w-5 h-5 bg-[#4ade801a] rounded-full flex items-center justify-center text-[#4ade80] text-[10px]">✓</span>
                        {item}
                    </li>
                ))}
            </ul>
            <button className="w-full py-[18px] text-xs font-semibold tracking-[2px] uppercase bg-transparent border border-caramel text-caramel hover:bg-caramel hover:text-espresso transition-all duration-300">Contact Sales</button>
        </div>
      </div>
    </section>
  );
};

export default Pricing;