'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import type { Script } from '@/lib/db/schema';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { Card, CardContent } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Play, Pause, Monitor, Maximize, Minimize, RefreshCw, CaseUpper } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface TeleprompterPrefs {
  scrollSpeed: number;
  fontSize: number;
  lineSpacing: number;
}

export default function TeleprompterView({ script }: { script: Script }) {
  const [prefs, setPrefs] = useLocalStorage<TeleprompterPrefs>('teleprompter-prefs', {
    scrollSpeed: 20,
    fontSize: 64,
    lineSpacing: 1.8,
  });

  const [isScrolling, setIsScrolling] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [isMirrorMode, setIsMirrorMode] = useState(false);
  const [isUppercase, setIsUppercase] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<number>(0);

  const toggleScrolling = () => setIsScrolling((prev) => !prev);

  const resetScroll = () => {
    if (contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  };

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullScreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullScreen(false);
      }
    }
  };

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullScreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const scroll = useCallback(() => {
    if (isScrolling && contentRef.current) {
      contentRef.current.scrollTop += prefs.scrollSpeed / 60;
      scrollRef.current = requestAnimationFrame(scroll);
    }
  }, [isScrolling, prefs.scrollSpeed]);

  useEffect(() => {
    if (isScrolling) {
      scrollRef.current = requestAnimationFrame(scroll);
    }
    return () => cancelAnimationFrame(scrollRef.current);
  }, [isScrolling, scroll]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        toggleScrolling();
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        setPrefs(p => ({ ...p, scrollSpeed: Math.min(p.scrollSpeed + 2, 100) }));
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        setPrefs(p => ({ ...p, scrollSpeed: Math.max(p.scrollSpeed - 2, 0) }));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setPrefs]);

  const formattedContent = (script.content || '')
    .split(/(\s*\n\s*\n\s*)/g) // Split by double line breaks, keeping the delimiter
    .map((part, index) => {
      if (index % 2 === 1) { // This is the double line break
        return <div key={index} className="h-[1.5em]" aria-hidden="true" />;
      }
      return part.split(/(\*\*.*?\*\*|\*\w+\*|__.*?__)/g).map((text, i) => {
        if (text.startsWith('**') && text.endsWith('**')) {
          return <strong key={i} className="bg-yellow-300 text-black px-1 rounded">{text.slice(2, -2)}</strong>;
        }
        return <span key={i}>{text}</span>;
      });
    });

  const containerClasses = cn(
    'teleprompter-view bg-black text-white relative flex flex-col overflow-hidden transition-all duration-300',
    isFullScreen ? 'fixed inset-0 z-50 p-12' : 'rounded-lg h-96'
  );

  return (
    <TooltipProvider>
      <div className={containerClasses}>
        <div
          ref={contentRef}
          className="flex-1 overflow-y-auto p-8 font-headline scroll-smooth"
          style={{
            fontSize: `${prefs.fontSize}px`,
            lineHeight: prefs.lineSpacing,
            transform: isMirrorMode ? 'scaleX(-1)' : 'none',
            textTransform: isUppercase ? 'uppercase' : 'none',
          }}
        >
          <div style={{ transform: isMirrorMode ? 'scaleX(-1)' : 'none' }}>
            {formattedContent}
          </div>
        </div>

        <div className="absolute top-4 right-4 flex items-center gap-2 opacity-20 hover:opacity-100 transition-opacity">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/20 hover:text-white" onClick={toggleFullScreen}>
                {isFullScreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{isFullScreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="grid gap-6">
            <div className="grid grid-cols-3 gap-4 items-center">
              <Button onClick={toggleScrolling} className="w-full">
                {isScrolling ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
                {isScrolling ? 'Pause' : 'Start'}
              </Button>
               <Button onClick={resetScroll} variant="outline" className="w-full">
                <RefreshCw className="mr-2 h-4 w-4" />
                Reset
              </Button>
              <div className="flex items-center space-x-2">
                <Switch id="mirror-mode" checked={isMirrorMode} onCheckedChange={setIsMirrorMode} />
                <Label htmlFor="mirror-mode" className="flex items-center gap-2">
                  <Monitor className="h-4 w-4" />
                  Mirror
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Switch id="uppercase-mode" checked={isUppercase} onCheckedChange={setIsUppercase} />
                <Label htmlFor="uppercase-mode" className="flex items-center gap-2">
                  <CaseUpper className="h-4 w-4" />
                  Uppercase
                </Label>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="scroll-speed">Scroll Speed: {prefs.scrollSpeed}</Label>
              <Slider
                id="scroll-speed"
                min={0}
                max={100}
                step={1}
                value={[prefs.scrollSpeed]}
                onValueChange={([val]) => setPrefs({ ...prefs, scrollSpeed: val })}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="font-size">Font Size: {prefs.fontSize}px</Label>
              <Slider
                id="font-size"
                min={16}
                max={150}
                step={2}
                value={[prefs.fontSize]}
                onValueChange={([val]) => setPrefs({ ...prefs, fontSize: val })}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="line-spacing">Line Spacing: {prefs.lineSpacing}</Label>
              <Slider
                id="line-spacing"
                min={1}
                max={3}
                step={0.1}
                value={[prefs.lineSpacing]}
                onValueChange={([val]) => setPrefs({ ...prefs, lineSpacing: val })}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </TooltipProvider>
  );
}
