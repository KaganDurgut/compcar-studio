/**
 * CompCar Studio - Scrolling Marquee Text Component
 * Automatically detects whether text overflows container.
 * When text overflows, it smoothly scrolls horizontally like real car dashboard OLED/LCD screens.
 */

import React, { useRef, useState, useEffect } from 'react';

interface MarqueeTextProps {
  text: string;
  className?: string;
}

export const MarqueeText: React.FC<MarqueeTextProps> = ({
  text,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);

  useEffect(() => {
    const checkOverflow = () => {
      if (containerRef.current && textRef.current) {
        const overflows = textRef.current.scrollWidth > containerRef.current.clientWidth + 2;
        setIsOverflowing(overflows);
      }
    };

    checkOverflow();
    window.addEventListener('resize', checkOverflow);
    return () => window.removeEventListener('resize', checkOverflow);
  }, [text]);

  if (!isOverflowing) {
    return (
      <div ref={containerRef} className={`w-full overflow-hidden whitespace-nowrap truncate ${className}`}>
        <span ref={textRef}>{text}</span>
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`w-full overflow-hidden whitespace-nowrap relative ${className}`}>
      <div className="animate-marquee">
        <span ref={textRef} className="inline-block pr-8">{text}</span>
        <span className="inline-block pr-8">{text}</span>
      </div>
    </div>
  );
};

export default MarqueeText;

