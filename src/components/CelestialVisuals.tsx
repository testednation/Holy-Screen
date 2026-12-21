import React from 'react';
import { WeatherData } from '../types/dashboard';

export type VisualIconStyle = 'illustrated' | 'emoji';

export const VISUAL_ICON_STYLE_KEY = 'orah_zman_visual_style_v1';

export function loadVisualIconStyle(): VisualIconStyle {
  try {
    const saved = localStorage.getItem(VISUAL_ICON_STYLE_KEY);
    if (saved === 'emoji' || saved === 'illustrated') return saved;
  } catch {
    // ignore storage errors
  }
  return 'illustrated';
}

export function saveVisualIconStyle(style: VisualIconStyle): void {
  try {
    localStorage.setItem(VISUAL_ICON_STYLE_KEY, style);
    window.dispatchEvent(
      new CustomEvent('orah-visual-style-change', { detail: style })
    );
  } catch {
    // ignore storage errors
  }
}

export function getWeatherEmoji(weatherCode: number, isDay = true): string {
  if (weatherCode === 0) return isDay ? '☀️' : '🌙';
  if (weatherCode === 1) return isDay ? '🌤️' : '🌙';
  if (weatherCode === 2) return isDay ? '⛅' : '☁️';
  if (weatherCode === 3) return '☁️';
  if (weatherCode === 45 || weatherCode === 48) return '🌫️';
  if (weatherCode >= 51 && weatherCode <= 55) return '🌦️';
  if ((weatherCode >= 61 && weatherCode <= 65) || (weatherCode >= 80 && weatherCode <= 82)) {
    return '🌧️';
  }
  if (weatherCode >= 71 && weatherCode <= 77) return '❄️';
  if (weatherCode >= 95) return '⛈️';
  return isDay ? '🌤️' : '🌙';
}

export function getZmanEmoji(zmanId: string, category?: string): string {
  switch (zmanId) {
    case 'alot':
      return '🌆';
    case 'misheyakir':
      return '🌄';
    case 'sunrise':
      return '🌅';
    case 'shema_mga':
    case 'shema_gra':
      return '🌤️';
    case 'tefillah':
      return '☀️';
    case 'chatzot':
      return '🌞';
    case 'mincha_gedolah':
      return '☀️';
    case 'mincha_ketanah':
      return '⛅';
    case 'plag':
      return '🌇';
    case 'sunset':
      return '🌇';
    case 'tzeit':
      return '✨';
    case 'rabbeinu_tam':
      return '🌙';
    case 'chatzot_night':
    case 'midnight':
      return '🌌';
    default:
      if (category === 'dawn') return '🌄';
      if (category === 'morning') return '🌅';
      if (category === 'midday') return '☀️';
      if (category === 'afternoon') return '🌤️';
      if (category === 'evening') return '🌇';
      return '🌙';
  }
}

interface WeatherGraphicProps {
  weatherCode: number;
  isDay?: boolean;
  size?: 'sm' | 'md' | 'lg';
  styleMode?: VisualIconStyle;
  className?: string;
}

export const CurrentWeatherVisual: React.FC<WeatherGraphicProps> = ({
  weatherCode,
  isDay = true,
  size = 'md',
  styleMode = 'illustrated',
  className = '',
}) => {
  const dim = size === 'lg' ? 36 : size === 'sm' ? 20 : 28;
  const emojiSize =
    size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-sm' : 'text-lg';

  if (styleMode === 'emoji') {
    return (
      <span
        className={`inline-flex items-center justify-center leading-none select-none shrink-0 ${emojiSize} ${className}`}
        role="img"
        aria-label="Current weather condition"
      >
        {getWeatherEmoji(weatherCode, isDay)}
      </span>
    );
  }

  const isClear = weatherCode === 0;
  const isPartlyCloudy = weatherCode === 1 || weatherCode === 2;
  const isCloudy = weatherCode === 3;
  const isFog = weatherCode === 45 || weatherCode === 48;
  const isRain =
    (weatherCode >= 51 && weatherCode <= 65) ||
    (weatherCode >= 80 && weatherCode <= 82);
  const isSnow = weatherCode >= 71 && weatherCode <= 77;
  const isStorm = weatherCode >= 95;

  return (
    <svg
      width={dim}
      height={dim}
      viewBox="0 0 32 32"
      fill="none"
      className={`shrink-0 ${className}`}
      role="img"
      aria-label="Current weather illustration"
    >
      {/* Clear Daytime Sun */}
      {isClear && isDay && (
        <g>
          <circle cx="16" cy="16" r="7" fill="#F59E0B" />
          <circle cx="16" cy="16" r="5" fill="#FDE047" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const x1 = 16 + Math.cos(rad) * 9.5;
            const y1 = 16 + Math.sin(rad) * 9.5;
            const x2 = 16 + Math.cos(rad) * 13;
            const y2 = 16 + Math.sin(rad) * 13;
            return (
              <line
                key={deg}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#F59E0B"
                strokeWidth="2"
                strokeLinecap="round"
              />
            );
          })}
        </g>
      )}

      {/* Clear Night Moon + Stars */}
      {isClear && !isDay && (
        <g>
          <path
            d="M21.5 19.8A8 8 0 0 1 12.2 10.5a8.1 8.1 0 1 0 9.3 9.3Z"
            fill="#FBBF24"
          />
          <circle cx="22.5" cy="9.5" r="1.4" fill="#FDE68A" />
          <circle cx="25.5" cy="14" r="1" fill="#FDE68A" />
          <circle cx="18" cy="7.5" r="0.9" fill="#FEF3C7" />
        </g>
      )}

      {/* Partly Cloudy (Sun or Moon behind Cloud) */}
      {isPartlyCloudy && (
        <g>
          {isDay ? (
            <>
              <circle cx="12" cy="12" r="5" fill="#F59E0B" />
              <circle cx="12" cy="12" r="3.4" fill="#FDE047" />
            </>
          ) : (
            <path
              d="M15.5 13.8A5.2 5.2 0 0 1 9.5 7.8a5.4 5.4 0 1 0 6 6Z"
              fill="#FBBF24"
            />
          )}
          <path
            d="M11 23h12.2a4.3 4.3 0 0 0 .5-8.55A5.8 5.8 0 0 0 12.4 13a4.6 4.6 0 0 0-1.4 10Z"
            fill="#CBD5E1"
          />
          <path
            d="M11.6 22.5h11.3a3.7 3.7 0 0 0 .4-7.35A5.1 5.1 0 0 0 13 13.8a4 4 0 0 0-1.4 8.7Z"
            fill="#F1F5F9"
          />
        </g>
      )}

      {/* Overcast */}
      {isCloudy && (
        <g>
          <path
            d="M8.5 22.5h15a4.8 4.8 0 0 0 .6-9.55A6.5 6.5 0 0 0 11.4 11.2a5.2 5.2 0 0 0-2.9 11.3Z"
            fill="#94A3B8"
          />
          <path
            d="M9.5 21.8h13.5a4 4 0 0 0 .4-7.95A5.5 5.5 0 0 0 12.6 12.4a4.4 4.4 0 0 0-3.1 9.4Z"
            fill="#CBD5E1"
          />
        </g>
      )}

      {/* Fog */}
      {isFog && (
        <g>
          <path
            d="M9 17.5h14.5a4 4 0 0 0 .4-7.95A5.4 5.4 0 0 0 13 8.2a4.4 4.4 0 0 0-4 9.3Z"
            fill="#CBD5E1"
          />
          <line x1="7" y1="21.5" x2="25" y2="21.5" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
          <line x1="9.5" y1="25.5" x2="22.5" y2="25.5" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {/* Rain / Drizzle */}
      {isRain && (
        <g>
          <path
            d="M8.5 18.5h15a4.3 4.3 0 0 0 .5-8.55A5.8 5.8 0 0 0 12.5 8.5a4.6 4.6 0 0 0-4 10Z"
            fill="#94A3B8"
          />
          <line x1="11.5" y1="21.5" x2="10" y2="26.5" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
          <line x1="16.5" y1="21.5" x2="15" y2="26.5" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
          <line x1="21.5" y1="21.5" x2="20" y2="26.5" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {/* Snow */}
      {isSnow && (
        <g>
          <path
            d="M8.5 18.5h15a4.3 4.3 0 0 0 .5-8.55A5.8 5.8 0 0 0 12.5 8.5a4.6 4.6 0 0 0-4 10Z"
            fill="#CBD5E1"
          />
          <circle cx="11" cy="23.5" r="1.6" fill="#BAE6FD" />
          <circle cx="16" cy="25.5" r="1.6" fill="#E0F2FE" />
          <circle cx="21" cy="23.5" r="1.6" fill="#BAE6FD" />
        </g>
      )}

      {/* Thunderstorm */}
      {isStorm && (
        <g>
          <path
            d="M8.5 18h15a4.3 4.3 0 0 0 .5-8.55A5.8 5.8 0 0 0 12.5 8a4.6 4.6 0 0 0-4 10Z"
            fill="#64748B"
          />
          <path
            d="M17.2 18.5L13.4 24h3.1l-1 4.5 4.8-6.2h-3.1l1-3.8Z"
            fill="#FACC15"
          />
        </g>
      )}

      {/* Fallback Fair */}
      {!isClear &&
        !isPartlyCloudy &&
        !isCloudy &&
        !isFog &&
        !isRain &&
        !isSnow &&
        !isStorm && (
          <g>
            <circle cx="16" cy="16" r="6.5" fill="#F59E0B" />
            <circle cx="16" cy="16" r="4.5" fill="#FDE047" />
          </g>
        )}
    </svg>
  );
};

interface ZmanVisualIconProps {
  zmanId: string;
  category?: string;
  size?: 'sm' | 'md' | 'lg';
  styleMode?: VisualIconStyle;
  className?: string;
}

export const ZmanVisualIcon: React.FC<ZmanVisualIconProps> = ({
  zmanId,
  category,
  size = 'md',
  styleMode = 'illustrated',
  className = '',
}) => {
  const dim = size === 'lg' ? 28 : size === 'sm' ? 18 : 22;
  const emojiSize =
    size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-xs' : 'text-base';

  if (styleMode === 'emoji') {
    return (
      <span
        className={`inline-flex items-center justify-center leading-none select-none shrink-0 ${emojiSize} ${className}`}
        aria-hidden="true"
      >
        {getZmanEmoji(zmanId, category)}
      </span>
    );
  }

  // Sunrise (Netz HaChama) — Glowing golden sun rising above horizon line with upward arrow rays
  if (zmanId === 'sunrise') {
    return (
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <path d="M3 17.5h18" stroke="#D97706" strokeWidth="1.7" strokeLinecap="round" />
        <path d="M6.5 17.5a5.5 5.5 0 0 1 11 0" fill="#F59E0B" />
        <path d="M8.5 17.5a3.5 3.5 0 0 1 7 0" fill="#FDE047" />
        <path d="M12 4.5v3.2m0-3.2-1.8 1.8M12 4.5l1.8 1.8" stroke="#F59E0B" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="5.2" y1="11.2" x2="6.8" y2="12.6" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="18.8" y1="11.2" x2="17.2" y2="12.6" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  // Sunset (Shkiah) — Deep amber-vermilion sun sinking into horizon line with gentle downward rays
  if (zmanId === 'sunset') {
    return (
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <path d="M3 16.5h18" stroke="#EA580C" strokeWidth="1.7" strokeLinecap="round" />
        <path d="M6.5 16.5a5.5 5.5 0 0 1 11 0" fill="#EA580C" />
        <path d="M8.5 16.5a3.5 3.5 0 0 1 7 0" fill="#FB923C" />
        <path d="M12 8.2V5m0 3.2-1.8-1.8M12 8.2l1.8-1.8" stroke="#F97316" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M6 19.8h12" stroke="#C2410C" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      </svg>
    );
  }

  // Dawn (Alot HaShachar & Misheyakir) — Deep indigo twilight band warming into soft gold horizon
  if (zmanId === 'alot' || zmanId === 'misheyakir' || category === 'dawn') {
    return (
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <path d="M3 17.5h18" stroke="#818CF8" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M7.5 17.5a4.5 4.5 0 0 1 9 0" fill={zmanId === 'misheyakir' ? '#FBBF24' : '#6366F1'} opacity="0.85" />
        <circle cx="8" cy="8.5" r="1.2" fill="#A5B4FC" />
        <circle cx="16.5" cy="7.5" r="1" fill="#FDE68A" />
        <path d="M6 14.5h12" stroke="#F59E0B" strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />
      </svg>
    );
  }

  // Midday Zenith (Chatzot) — High bright radiant sun
  if (zmanId === 'chatzot' || category === 'midday') {
    return (
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="5" fill="#F59E0B" />
        <circle cx="12" cy="12" r="3.2" fill="#FEF08A" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return (
            <line
              key={deg}
              x1={12 + Math.cos(rad) * 7.2}
              y1={12 + Math.sin(rad) * 7.2}
              x2={12 + Math.cos(rad) * 9.8}
              y2={12 + Math.sin(rad) * 9.8}
              stroke="#F59E0B"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          );
        })}
      </svg>
    );
  }

  // Morning (Shema / Tefillah)
  if (
    zmanId === 'shema_mga' ||
    zmanId === 'shema_gra' ||
    zmanId === 'tefillah' ||
    category === 'morning'
  ) {
    return (
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <circle cx="12" cy="11.5" r="4.5" fill="#FBBF24" />
        <circle cx="12" cy="11.5" r="2.8" fill="#FEF08A" />
        <line x1="12" y1="3.5" x2="12" y2="5.5" stroke="#F59E0B" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="5.5" y1="7" x2="7" y2="8.2" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="18.5" y1="7" x2="17" y2="8.2" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M4.5 19h15" stroke="#D97706" strokeWidth="1.4" strokeLinecap="round" opacity="0.55" />
      </svg>
    );
  }

  // Afternoon (Mincha Gedolah, Mincha Ketanah, Plag HaMincha)
  if (
    zmanId === 'mincha_gedolah' ||
    zmanId === 'mincha_ketanah' ||
    zmanId === 'plag' ||
    category === 'afternoon'
  ) {
    const isPlag = zmanId === 'plag';
    return (
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <circle cx="14.5" cy={isPlag ? '13.5' : '11.5'} r="4.2" fill={isPlag ? '#EA580C' : '#F59E0B'} />
        <circle cx="14.5" cy={isPlag ? '13.5' : '11.5'} r="2.5" fill={isPlag ? '#FDBA74' : '#FDE047'} />
        <path d="M3.5 19h17" stroke={isPlag ? '#EA580C' : '#D97706'} strokeWidth="1.5" strokeLinecap="round" opacity="0.65" />
        <line x1="5" y1="15.5" x2="9" y2="15.5" stroke="#F59E0B" strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
      </svg>
    );
  }

  // Tzeit HaKochavim (3 Stars emerging at nightfall)
  if (zmanId === 'tzeit') {
    return (
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <path
          d="M12 4.5l1.1 2.7 2.9.3-2.2 1.9.7 2.8-2.5-1.5-2.5 1.5.7-2.8L8 7.5l2.9-.3L12 4.5Z"
          fill="#FBBF24"
        />
        <circle cx="6.2" cy="14.5" r="1.5" fill="#93C5FD" />
        <circle cx="17.8" cy="15.2" r="1.5" fill="#FDE68A" />
        <path d="M4 19.5h16" stroke="#6366F1" strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
      </svg>
    );
  }

  // Nightfall / Rabbeinu Tam / Chatzot HaLaylah — Crescent Moon & Star
  return (
    <svg
      width={dim}
      height={dim}
      viewBox="0 0 24 24"
      fill="none"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path
        d="M17.8 15.2A6.5 6.5 0 0 1 9.8 7.2a6.6 6.6 0 1 0 8 8Z"
        fill="#818CF8"
      />
      <circle cx="17" cy="7.5" r="1.3" fill="#FDE68A" />
      <circle cx="19.5" cy="11.2" r="0.9" fill="#C7D2FE" />
    </svg>
  );
};

interface WeatherSunriseStripProps {
  weather: WeatherData | null;
  sunriseFormatted: string;
  sunsetFormatted: string;
  tempUnit?: 'F' | 'C';
  styleMode?: VisualIconStyle;
  darkSurface?: boolean;
}

export const WeatherSunriseStrip: React.FC<WeatherSunriseStripProps> = ({
  weather,
  sunriseFormatted,
  sunsetFormatted,
  tempUnit = 'F',
  styleMode = 'illustrated',
  darkSurface = false,
}) => {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-xs ${
        darkSurface
          ? 'bg-stone-900/75 border-stone-800 text-stone-200'
          : 'bg-stone-50/90 dark:bg-stone-900/60 border-stone-200/80 dark:border-stone-800 text-stone-700 dark:text-stone-200'
      }`}
    >
      {/* Current Weather Visual */}
      <div className="flex items-center gap-2.5 min-w-0">
        {weather ? (
          <>
            <CurrentWeatherVisual
              weatherCode={weather.weatherCode}
              isDay={weather.isDay}
              size="md"
              styleMode={styleMode}
            />
            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5">
                <span
                  className={`font-semibold tabular-nums text-sm ${
                    darkSurface
                      ? 'text-white'
                      : 'text-stone-900 dark:text-stone-100'
                  }`}
                >
                  {tempUnit === 'F'
                    ? `${Math.round(weather.currentTempF)}°F`
                    : `${Math.round(weather.currentTempC)}°C`}
                </span>
                <span
                  className={`truncate ${
                    darkSurface
                      ? 'text-stone-300'
                      : 'text-stone-600 dark:text-stone-300'
                  }`}
                >
                  {weather.conditionText}
                </span>
              </div>
              <div
                className={`text-[11px] tabular-nums ${
                  darkSurface
                    ? 'text-stone-400'
                    : 'text-stone-500 dark:text-stone-400'
                }`}
              >
                H:
                {tempUnit === 'F'
                  ? Math.round(weather.highF)
                  : Math.round(weather.highC)}
                ° · L:
                {tempUnit === 'F'
                  ? Math.round(weather.lowF)
                  : Math.round(weather.lowC)}
                ° · Humidity {weather.humidity}%
              </div>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2 text-stone-400">
            <CurrentWeatherVisual
              weatherCode={1}
              isDay
              size="sm"
              styleMode={styleMode}
            />
            <span>Local sky conditions</span>
          </div>
        )}
      </div>

      {/* Sunrise (Netz) & Sunset (Shkiah) Visual Pair */}
      <div className="flex items-center gap-4 shrink-0">
        <div className="flex items-center gap-1.5">
          <ZmanVisualIcon zmanId="sunrise" size="md" styleMode={styleMode} />
          <div>
            <div
              className={`text-[10px] leading-tight ${
                darkSurface
                  ? 'text-stone-400'
                  : 'text-stone-500 dark:text-stone-400'
              }`}
            >
              Netz · Sunrise
            </div>
            <div
              className={`font-mono tabular-nums font-semibold text-xs ${
                darkSurface
                  ? 'text-amber-300'
                  : 'text-amber-800 dark:text-amber-400'
              }`}
            >
              {sunriseFormatted}
            </div>
          </div>
        </div>

        <div
          className={`w-px h-6 ${
            darkSurface ? 'bg-stone-800' : 'bg-stone-200 dark:bg-stone-800'
          }`}
          aria-hidden="true"
        />

        <div className="flex items-center gap-1.5">
          <ZmanVisualIcon zmanId="sunset" size="md" styleMode={styleMode} />
          <div>
            <div
              className={`text-[10px] leading-tight ${
                darkSurface
                  ? 'text-stone-400'
                  : 'text-stone-500 dark:text-stone-400'
              }`}
            >
              Shkiah · Sunset
            </div>
            <div
              className={`font-mono tabular-nums font-semibold text-xs ${
                darkSurface
                  ? 'text-orange-300'
                  : 'text-orange-800 dark:text-orange-400'
              }`}
            >
              {sunsetFormatted}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
