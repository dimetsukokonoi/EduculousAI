import React from 'react';

const Contact: React.FC = () => {
  return (
    <section className="min-h-screen pt-[120px] px-[30px] pb-[80px] md:px-[80px]">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_1.5fr] max-w-[1200px] mx-auto overflow-hidden">
            <div className="bg-dark-roast p-[80px_60px] relative">
                <div className="absolute top-0 right-0 w-[3px] h-full bg-gradient-to-b from-transparent via-caramel to-transparent"></div>
                <span className="block text-[11px] tracking-[4px] uppercase text-caramel mb-[30px]">Get in Touch</span>
                <h2 className="text-[42px] font-light leading-[1.2] mb-[30px]">
                    Let's Start a<br/>
                    <span className="font-serif italic text-caramel">Conversation</span>
                </h2>
                <p className="text-sm leading-[1.8] text-latte opacity-70 mb-[50px]">Have questions? Want a demo? We'd love to hear from you. Our team typically responds within 24 hours.</p>
                <div className="border-t border-[#c9a66b1a] pt-10">
                    {[
                        { label: 'Email', value: 'hello@educulousai.com' },
                        { label: 'Location', value: 'San Francisco, CA' },
                        { label: 'Social', value: '@educulousai' }
                    ].map(item => (
                        <div key={item.label} className="mb-[30px]">
                            <div className="text-[10px] tracking-[3px] uppercase text-mocha mb-2">{item.label}</div>
                            <div className="text-lg text-cream">{item.value}</div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="bg-cream p-[80px_60px]">
                <h3 className="text-2xl text-coffee mb-10">Send us a message</h3>
                <form>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-[30px] mb-[30px]">
                        <div className="mb-[30px] md:mb-0">
                            <label className="block text-[11px] tracking-[2px] uppercase text-coffee mb-3">First Name</label>
                            <input type="text" className="w-full py-[15px] text-base bg-transparent border-b border-latte text-espresso focus:outline-none focus:border-coffee transition-colors placeholder:text-mocha placeholder:opacity-50" placeholder="John" />
                        </div>
                        <div>
                            <label className="block text-[11px] tracking-[2px] uppercase text-coffee mb-3">Last Name</label>
                            <input type="text" className="w-full py-[15px] text-base bg-transparent border-b border-latte text-espresso focus:outline-none focus:border-coffee transition-colors placeholder:text-mocha placeholder:opacity-50" placeholder="Doe" />
                        </div>
                    </div>
                    <div className="mb-[30px]">
                         <label className="block text-[11px] tracking-[2px] uppercase text-coffee mb-3">Email</label>
                         <input type="email" className="w-full py-[15px] text-base bg-transparent border-b border-latte text-espresso focus:outline-none focus:border-coffee transition-colors placeholder:text-mocha placeholder:opacity-50" placeholder="john@university.edu" />
                    </div>
                    <div className="mb-[30px]">
                         <label className="block text-[11px] tracking-[2px] uppercase text-coffee mb-3">Message</label>
                         <textarea className="w-full py-[15px] h-[120px] resize-none text-base bg-transparent border-b border-latte text-espresso focus:outline-none focus:border-coffee transition-colors placeholder:text-mocha placeholder:opacity-50" placeholder="Tell us what you're looking for..."></textarea>
                    </div>
                    <button type="submit" className="w-full p-5 text-[13px] font-semibold tracking-[2px] uppercase bg-coffee text-cream border-none cursor-pointer transition-all duration-300 hover:bg-espresso hover:shadow-lg clip-form-submit">Send Message</button>
                </form>
            </div>
        </div>
    </section>
  );
};

export default Contact;