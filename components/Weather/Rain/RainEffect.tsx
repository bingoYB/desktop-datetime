"use client";
import React, { useEffect, useRef } from 'react';
import RainRenderer from "./RainRenderer";
import Raindrops from "./Raindrops";
import loadImages from "./image-loader";
import createCanvas from "./create-canvas";
import { weatherData, WeatherType, WeatherData } from './rain-utils';

interface RainEffectProps {
  type?: WeatherType;
  /** Sky colours, zenith to horizon. Replaces the photo behind the drops. */
  sky?: string[];
}

/** A soft, out-of-focus sky: enough variation for the drops to refract. */
function paintSky(context: CanvasRenderingContext2D, width: number, height: number, sky: string[]) {
  const gradient = context.createLinearGradient(0, 0, 0, height);
  sky.forEach((color, index) => gradient.addColorStop(index / (sky.length - 1), color));
  context.globalAlpha = 1;
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
  context.fillStyle = "rgba(6, 10, 18, 0.42)";
  context.fillRect(0, 0, width, height);

  context.globalAlpha = 0.34;
  for (let index = 0; index < 16; index += 1) {
    // Golden-ratio spacing scatters the lights without looking random per frame.
    const x = ((index * 0.618) % 1) * width;
    const y = height * (0.5 + 0.42 * ((index * 0.382) % 1));
    const radius = width * (0.02 + 0.035 * ((index * 0.271) % 1));
    context.fillStyle = sky[2 + (index % 2)];
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;
}

const DropColorSrc = "/weather/rain/drop-color.png";
const DropAlphaSrc = "/weather/rain/drop-alpha.png";
const BackgroundSrc = "/background.jpeg";

export default function RainEffect({ type = 'rain', sky }: RainEffectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const rendererRef = useRef<RainRenderer | null>(null);
  const raindropsRef = useRef<Raindrops | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const skyRef = useRef(sky);
  const repaintRef = useRef<(() => void) | null>(null);

  // The sky shifts every minute; repaint the textures instead of restarting WebGL.
  useEffect(() => {
    skyRef.current = sky;
    repaintRef.current?.();
  }, [sky]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let disposed = false;
    let flashTimeout: ReturnType<typeof setTimeout> | undefined;

    let textureFg: HTMLCanvasElement;
    let textureFgCtx: CanvasRenderingContext2D;
    let textureBg: HTMLCanvasElement;
    let textureBgCtx: CanvasRenderingContext2D;
    
    let dropAlpha: HTMLImageElement;
    let dropColor: HTMLImageElement;
    let background: HTMLImageElement;

    const textureFgSize = {
      width: 512,
      height: 512
    };
    const textureBgSize = {
      width: 512,
      height: 512
    };

    const loadTextures = () => {
      return loadImages([
        { name: "dropAlpha", src: DropAlphaSrc },
        { name: "dropColor", src: DropColorSrc },
        { name: "background", src: BackgroundSrc },
      ]).then((images) => {
        dropColor = images.dropColor.img;
        dropAlpha = images.dropAlpha.img;
        background = images.background.img;
      });
    };

    const init = () => {
       if (disposed) return;

       const dpi = Math.min(window.devicePixelRatio || 1, 1);
       const rect = container.getBoundingClientRect();

       canvas.width = rect.width * dpi;
       canvas.height = rect.height * dpi;
       canvas.style.width = `${rect.width}px`;
       canvas.style.height = `${rect.height}px`;

       const raindrops = new Raindrops(
         canvas.width,
         canvas.height,
         dpi,
         dropAlpha,
         dropColor,
         {
           trailRate: 1,
           trailScaleRange: [0.2, 0.45],
           collisionRadius: 0.45,
           dropletsCleaningRadiusMultiplier: 0.28,
         }
       );
       raindropsRef.current = raindrops;

       textureFg = createCanvas(textureFgSize.width, textureFgSize.height)!;
       textureFgCtx = textureFg.getContext('2d')!;
       textureBg = createCanvas(textureBgSize.width, textureBgSize.height)!;
       textureBgCtx = textureBg.getContext('2d')!;

       generateTextures();

       const renderer = new RainRenderer(canvas, raindrops.canvas, textureFg, textureBg, null, {
         brightness: 1.04,
         alphaMultiply: 16,
         alphaSubtract: 4,
         minRefraction: 128,
       });
       rendererRef.current = renderer;
       repaintRef.current = () => {
         generateTextures();
         renderer.updateTextures();
       };

       setupWeather();

    };

    const setupWeather = () => {
       const curWeatherData = { ...weatherData[type] };

       
       if (type === 'storm' || type === 'fallout') {
         setupLightningFlicker(curWeatherData);
       } else {
           if (intervalRef.current) clearInterval(intervalRef.current);
       }
       
       if (raindropsRef.current) {
         raindropsRef.current.options = { ...raindropsRef.current.options, ...curWeatherData };
         raindropsRef.current.clearDrops();
       }
    };
    
    const setupLightningFlicker = (data: WeatherData) => {
        if (intervalRef.current) clearInterval(intervalRef.current);
        const minInterval = 1000;
        const maxInterval = 5000;
        const flashChance = typeof data.flashChance === 'number' ? data.flashChance : 0;
        const interval = minInterval + (maxInterval - minInterval) * (1 - flashChance);
        
        intervalRef.current = setInterval(() => {
            const renderer = rendererRef.current;
            if (renderer && renderer.gl && renderer.programWater) { // check programWater
                 const flicker = Math.random() * 2.0;
                 renderer.gl.useProgram(renderer.programWater);
                 renderer.gl.createUniform("1f", "lightningFlash", flicker);
                 clearTimeout(flashTimeout);
                 flashTimeout = setTimeout(() => {
                     if (!disposed && renderer.gl && renderer.programWater) {
                        renderer.gl.useProgram(renderer.programWater);
                        renderer.gl.createUniform("1f", "lightningFlash", 0.0);
                     }
                 }, 100 + Math.random() * 200);
            }
        }, interval);
    };

    const generateTextures = () => {
      if (skyRef.current) {
        paintSky(textureBgCtx, textureBgSize.width, textureBgSize.height, skyRef.current);
        paintSky(textureFgCtx, textureFgSize.width, textureFgSize.height, skyRef.current);
        return;
      }
      if (!background) return;

      // Draw the loaded background image to both textures
      textureBgCtx.drawImage(background, 0, 0, textureBgSize.width, textureBgSize.height);
      textureFgCtx.drawImage(background, 0, 0, textureFgSize.width, textureFgSize.height);
    };

    loadTextures().then(() => {

        init();
    }).catch(error => {
        console.error('Failed to load textures for rain effect:', error);
    });

    // Cleanup
    return () => {
        disposed = true;
        repaintRef.current = null;
        clearTimeout(flashTimeout);
        if (intervalRef.current) clearInterval(intervalRef.current);
        if (rendererRef.current) rendererRef.current.destroy();
        if (raindropsRef.current) raindropsRef.current.destroy();
        rendererRef.current = null;
        raindropsRef.current = null;
    };
  }, [type]);

  return (
    <div ref={containerRef} className="absolute inset-0 pointer-events-none" style={{ zIndex: 0 }}>
      {/* Canvas is sized by JS */}
      <canvas ref={canvasRef} id="container-weather" /> 
    </div>
  );
}
