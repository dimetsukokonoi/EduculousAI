import React from 'react';
import { SectionId } from '../types.ts';
import { ROOM_CONFIGS } from '../constants.ts';

interface RoomIndicatorProps {
  activeSection: SectionId;
}

const RoomIndicator: React.FC<RoomIndicatorProps> = ({ activeSection }) => {
  return (
    <div className="fixed bottom-10 left-10 z-[100] flex items-center gap-[15px]">
      <div className="w-2 h-2 bg-caramel rounded-full animate-pulse-slow"></div>
      <div className="text-[11px] tracking-[3px] uppercase text-latte">
        {ROOM_CONFIGS[activeSection].name}
      </div>
    </div>
  );
};

export default RoomIndicator;