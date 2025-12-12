import React, { ReactNode } from 'react';
import { SectionId } from '../types.ts';

interface SectionWrapperProps {
  id: SectionId;
  children: ReactNode;
}

const SectionWrapper: React.FC<SectionWrapperProps> = ({ id, children }) => {
  return (
    <div 
        id={id} 
        className="min-h-screen relative z-10"
    >
      {children}
    </div>
  );
};

export default SectionWrapper;