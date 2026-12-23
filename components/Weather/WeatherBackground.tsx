"use client"

import dynamic from 'next/dynamic';
import { useAnimationAllowed } from '@/hooks/useAnimationAllowed';
import type { WeatherType as RainWeatherType } from './Rain/rain-utils';

const FogEffect = dynamic(() => import('./Fog/FogEffect'), { ssr: false });
const RainEffect = dynamic(() => import('./Rain/RainEffect'), { ssr: false });
const SnowEffect = dynamic(() => import('./Snow/SnowEffect'), { ssr: false });

export type WeatherCondition = 'fog' | 'dense-fog' | 'rain' | 'storm' | 'drizzle' | 'snow' | 'gentle-snow' | 'storm-snow' | 'clear' | 'none';

interface WeatherBackgroundProps {
  weather: WeatherCondition;
  /** Sky colours, zenith to horizon, seen through the raindrops. */
  sky?: string[];
}

export default function WeatherBackground({ weather, sky }: WeatherBackgroundProps) {
  const animationAllowed = useAnimationAllowed();
  if (!animationAllowed || weather === 'none' || weather === 'clear') return null;

  // If Rain, RainEffect handles background because of webgl effects
  if (['rain', 'storm', 'drizzle'].includes(weather)) {
    let type: RainWeatherType = 'rain';
    if (weather === 'drizzle') type = 'drizzle';
    if (weather === 'storm') type = 'storm';

    return (
      <div className="fixed inset-0 w-full h-full" style={{ zIndex: 1 }}>
        <RainEffect type={type} sky={sky} />
      </div>
    );
  }

  // For others, we render the background explicitly
  return (
    <div className="fixed inset-0 w-full h-full" style={{ zIndex: 1 }}>
      {weather === 'fog' && <FogEffect type="light" />}
      {weather === 'dense-fog' && <FogEffect type="dense" />}
      {(weather === 'snow' || weather === 'gentle-snow') && <SnowEffect type="gentle" />}
      {weather === 'storm-snow' && <SnowEffect type="storm" />}
    </div>
  );
}
