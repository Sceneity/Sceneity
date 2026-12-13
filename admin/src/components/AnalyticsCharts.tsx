import React, { useState } from 'react';

export interface ChartDataPoint {
  label?: string | number | null;
  value: number;
  [key: string]: unknown;
}

export interface LineChartProps {
  data?: ChartDataPoint[];
  color?: string;
  gradientColor?: string;
  height?: number;
  valuePrefix?: string;
  valueSuffix?: string;
  id?: string;
}

export interface BarChartProps {
  data?: ChartDataPoint[];
  color?: string;
  height?: number;
  valuePrefix?: string;
  valueSuffix?: string;
  horizontal?: boolean;
}

export interface DonutChartProps {
  data?: ChartDataPoint[];
  height?: number;
  valuePrefix?: string;
  valueSuffix?: string;
}

/**
 * Modern Interactive SVG Line Chart
 */
export const LineChart = ({
  data = [],
  color = '#3b82f6',
  gradientColor: _gradientColor = 'rgba(59, 130, 246, 0.15)',
  height = 250,
  valuePrefix = '',
  valueSuffix = '',
  id = 'line-chart',
}: LineChartProps) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const chartData = data
    .map((item) => ({
      ...item,
      label: item?.label ?? '',
      value: Number.isFinite(Number(item?.value)) ? Number(item.value) : 0
    }))
    .filter((item) => item.label !== null);

  if (!chartData || chartData.length === 0) {
    return (
      <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
        No data available
      </div>
    );
  }

  // Layout settings
  const paddingLeft = 55;
  const paddingRight = 15;
  const paddingTop = 20;
  const paddingBottom = 30;
  const width = 600; // Relative SVG width

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  const values = chartData.map(d => d.value);
  const rawMinY = Math.min(...values);
  const rawMaxY = Math.max(...values);
  
  // Clean Y-axis scale bounds
  const minY = 0;
  const maxY = rawMaxY === 0 ? 100 : Math.ceil(rawMaxY * 1.15); // Add 15% headroom

  const getX = (index: number) => {
    if (chartData.length === 1) {
      return paddingLeft + chartWidth / 2;
    }
    return paddingLeft + (index / (chartData.length - 1)) * chartWidth;
  };
  const getY = (val: number) => {
    const denominator = maxY - minY || 1;
    const ratio = (val - minY) / denominator;
    return paddingTop + chartHeight - ratio * chartHeight;
  };

  // Generate SVG path points
  const points = chartData.map((d, i) => ({ x: getX(i), y: getY(d.value) }));
  
  // Straight line path
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const fillPath = `${linePath} L ${getX(chartData.length - 1)} ${paddingTop + chartHeight} L ${getX(0)} ${paddingTop + chartHeight} Z`;

  // Y-axis grid ticks (4 subdivisions)
  const yTicks = Array.from({ length: 5 }, (_, i) => minY + (i * (maxY - minY)) / 4);

  // X-axis ticks (limit density)
  const maxXTicks = 6;
  const xTickInterval = Math.max(1, Math.ceil(chartData.length / maxXTicks));
  const xTicks = chartData.filter((_, i) => i % xTickInterval === 0 || i === chartData.length - 1);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    // Map mouse X back to index
    const relativeX = mouseX - (paddingLeft / width) * rect.width;
    const chartWidthPixel = (chartWidth / width) * rect.width;
    if (chartData.length === 1 || chartWidthPixel <= 0) {
      setHoveredIndex(0);
      return;
    }
    const index = Math.min(
      chartData.length - 1,
      Math.max(0, Math.round((relativeX / chartWidthPixel) * (chartData.length - 1)))
    );
    setHoveredIndex(index);
  };

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <svg 
        width="100%" 
        height={height} 
        viewBox={`0 0 ${width} ${height}`}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoveredIndex(null)}
        style={{ overflow: 'visible', fontFamily: 'var(--font-main)', userSelect: 'none' }}
      >
        <defs>
          <linearGradient id={`gradient-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.25" />
            <stop offset="100%" stopColor={color} stopOpacity="0.00" />
          </linearGradient>
        </defs>

        {/* Horizontal grid lines */}
        {yTicks.map((val, i) => (
          <g key={i}>
            <line 
              x1={paddingLeft} 
              y1={getY(val)} 
              x2={width - paddingRight} 
              y2={getY(val)} 
              stroke="var(--border-light)" 
              strokeWidth="1"
              strokeDasharray={i === 0 ? "0" : "4 4"}
            />
            <text 
              x={paddingLeft - 10} 
              y={getY(val) + 4} 
              textAnchor="end" 
              fontSize="10px" 
              fill="var(--text-secondary)"
              fontWeight="500"
            >
              {valuePrefix}{val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}{valueSuffix}
            </text>
          </g>
        ))}

        {/* X-axis labels */}
        {chartData.map((d, i) => {
          if (i % xTickInterval !== 0 && i !== chartData.length - 1) return null;
          return (
            <text 
              key={i}
              x={getX(i)} 
              y={paddingTop + chartHeight + 18} 
              textAnchor="middle" 
              fontSize="9px" 
              fill="var(--text-secondary)"
              fontWeight="500"
            >
              {d.label}
            </text>
          );
        })}

        {/* Area fill */}
        <path d={fillPath} fill={`url(#gradient-${id})`} />

        {/* Main Line path */}
        <path 
          d={linePath} 
          fill="none" 
          stroke={color} 
          strokeWidth="2.5" 
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Dots on line */}
        {chartData.map((d, i) => (
          <circle 
            key={i}
            cx={getX(i)}
            cy={getY(d.value)}
            r={hoveredIndex === i ? 5.5 : 3}
            fill={hoveredIndex === i ? color : "var(--bg-card)"}
            stroke={color}
            strokeWidth={hoveredIndex === i ? 2.5 : 1.5}
            style={{ transition: 'r 0.1s ease, fill 0.1s ease' }}
          />
        ))}

        {/* Vertical hover guide line */}
        {hoveredIndex !== null && (
          <line 
            x1={getX(hoveredIndex)} 
            y1={paddingTop} 
            x2={getX(hoveredIndex)} 
            y2={paddingTop + chartHeight} 
            stroke={color} 
            strokeWidth="1" 
            strokeDasharray="2 2"
            opacity="0.7"
          />
        )}
      </svg>

      {/* Tooltip Overlay */}
      {hoveredIndex !== null && chartData[hoveredIndex] && (
        <div style={{
          position: 'absolute',
          top: Math.max(10, getY(chartData[hoveredIndex].value) - 65),
          left: `calc(${(getX(hoveredIndex) / width) * 100}% - 70px)`,
          width: '140px',
          background: 'var(--accent-primary)',
          color: '#ffffff',
          padding: '6px 10px',
          borderRadius: '6px',
          boxShadow: 'var(--shadow-md)',
          fontSize: '0.75rem',
          textAlign: 'center',
          pointerEvents: 'none',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          gap: '2px',
          border: '1px solid rgba(255,255,255,0.1)'
        }}>
          <span style={{ opacity: 0.8, fontSize: '0.65rem', fontWeight: 500 }}>
            {chartData[hoveredIndex].label}
          </span>
          <strong style={{ fontSize: '0.85rem', fontWeight: 600 }}>
            {valuePrefix}{chartData[hoveredIndex].value.toLocaleString()}{valueSuffix}
          </strong>
        </div>
      )}
    </div>
  );
};

/**
 * Modern SVG Horizontal / Vertical Bar Chart
 */
export const BarChart = ({
  data = [],
  color = '#10b981',
  height = 250,
  valuePrefix = '',
  valueSuffix = '',
  horizontal = false,
}: BarChartProps) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
        No data available
      </div>
    );
  }

  const values = data.map(d => d.value);
  const maxValue = Math.max(...values, 1);

  if (horizontal) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '10px 0' }}>
        {data.map((item, idx) => {
          const percent = (item.value / maxValue) * 100;
          return (
            <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 500 }}>
                <span style={{ color: 'var(--text-primary)' }}>{item.label}</span>
                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                  {valuePrefix}{item.value.toLocaleString()}{valueSuffix}
                </span>
              </div>
              <div style={{ 
                height: '8px', 
                width: '100%', 
                background: 'var(--border-light)', 
                borderRadius: '4px',
                overflow: 'hidden'
              }}>
                <div style={{
                  height: '100%',
                  width: `${percent}%`,
                  background: color,
                  borderRadius: '4px',
                  transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)'
                }} />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Vertical Bar Chart
  const paddingLeft = 50;
  const paddingRight = 15;
  const paddingTop = 20;
  const paddingBottom = 30;
  const width = 600;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;
  const barWidth = (chartWidth / data.length) * 0.6;
  const gap = (chartWidth / data.length) * 0.4;

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <svg 
        width="100%" 
        height={height} 
        viewBox={`0 0 ${width} ${height}`}
        style={{ overflow: 'visible', fontFamily: 'var(--font-main)', userSelect: 'none' }}
      >
        {/* Horizontal grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
          const val = Math.round(ratio * maxValue);
          const y = paddingTop + chartHeight - ratio * chartHeight;
          return (
            <g key={i}>
              <line 
                x1={paddingLeft} 
                y1={y} 
                x2={width - paddingRight} 
                y2={y} 
                stroke="var(--border-light)" 
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <text 
                x={paddingLeft - 10} 
                y={y + 4} 
                textAnchor="end" 
                fontSize="10px" 
                fill="var(--text-secondary)"
                fontWeight="500"
              >
                {valuePrefix}{val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}{valueSuffix}
              </text>
            </g>
          );
        })}

        {/* Bars */}
        {data.map((d, i) => {
          const ratio = d.value / maxValue;
          const barHeight = ratio * chartHeight;
          const x = paddingLeft + i * (barWidth + gap) + gap / 2;
          const y = paddingTop + chartHeight - barHeight;

          return (
            <g 
              key={i}
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
              style={{ cursor: 'pointer' }}
            >
              {/* Active hover pillar background */}
              <rect 
                x={x - gap / 4}
                y={paddingTop}
                width={barWidth + gap / 2}
                height={chartHeight}
                fill="transparent"
              />
              
              {/* Actual bar */}
              <rect 
                x={x} 
                y={y} 
                width={barWidth} 
                height={Math.max(barHeight, 2)} 
                fill={hoveredIndex === i ? color : `${color}dd`}
                rx="3"
                style={{ transition: 'fill 0.15s ease, y 0.3s ease, height 0.3s ease' }}
              />
              
              {/* X-axis label */}
              <text 
                x={x + barWidth / 2} 
                y={paddingTop + chartHeight + 16} 
                textAnchor="middle" 
                fontSize="9px" 
                fill="var(--text-secondary)"
                fontWeight="500"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Tooltip Overlay */}
      {hoveredIndex !== null && data[hoveredIndex] && (
        <div style={{
          position: 'absolute',
          top: Math.max(10, (paddingTop + chartHeight - (data[hoveredIndex].value / maxValue) * chartHeight) - 55),
          left: `calc(${( (paddingLeft + hoveredIndex * (barWidth + gap) + gap/2 + barWidth/2) / width) * 100}% - 60px)`,
          width: '120px',
          background: 'var(--accent-primary)',
          color: '#ffffff',
          padding: '6px 8px',
          borderRadius: '6px',
          boxShadow: 'var(--shadow-md)',
          fontSize: '0.75rem',
          textAlign: 'center',
          pointerEvents: 'none',
          zIndex: 10,
          border: '1px solid rgba(255,255,255,0.1)'
        }}>
          <div style={{ opacity: 0.8, fontSize: '0.65rem', marginBottom: '2px' }}>{data[hoveredIndex].label}</div>
          <strong style={{ fontSize: '0.85rem' }}>
            {valuePrefix}{data[hoveredIndex].value.toLocaleString()}{valueSuffix}
          </strong>
        </div>
      )}
    </div>
  );
};

/**
 * Modern SVG Donut/Pie Chart
 */
export const DonutChart = ({ data = [], height = 200, valuePrefix = '', valueSuffix = '' }: DonutChartProps) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
        No data available
      </div>
    );
  }

  const total = data.reduce((acc, d) => acc + d.value, 0);
  const colors = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#6b7280'];

  // Circle properties
  const size = 180;
  const radius = 60;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '24px', flexWrap: 'wrap', justifyContent: 'center' }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Base circle background */}
          <circle 
            cx={center} 
            cy={center} 
            r={radius} 
            fill="transparent" 
            stroke="var(--border-light)" 
            strokeWidth={strokeWidth} 
          />

          {data.map((item, idx) => {
            const percentage = total > 0 ? item.value / total : 0;
            const strokeLength = percentage * circumference;
            const priorOffset = data.slice(0, idx).reduce((sum, d) => sum + ((total > 0 ? d.value / total : 0) * circumference), 0);
            const strokeOffset = circumference - strokeLength - priorOffset;

            const segmentColor = colors[idx % colors.length];

            return (
              <circle 
                key={idx}
                cx={center} 
                cy={center} 
                r={radius} 
                fill="transparent" 
                stroke={segmentColor} 
                strokeWidth={hoveredIndex === idx ? strokeWidth + 3 : strokeWidth} 
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                transform={`rotate(-90 ${center} ${center})`}
                strokeLinecap="round"
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                style={{ 
                  cursor: 'pointer',
                  transition: 'stroke-width 0.2s ease, stroke 0.2s ease'
                }}
              />
            );
          })}
        </svg>

        {/* Center label */}
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center',
          pointerEvents: 'none',
          fontFamily: 'var(--font-main)'
        }}>
          {hoveredIndex !== null && data[hoveredIndex] ? (
            <>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {data[hoveredIndex].label}
              </div>
              <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                {total > 0 ? ((data[hoveredIndex].value / total) * 100).toFixed(1) : '0.0'}%
              </div>
            </>
          ) : (
            <>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Total
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                {valuePrefix}{total.toLocaleString()}{valueSuffix}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Legends list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', minWidth: '140px' }}>
        {data.map((item, idx) => {
          const percentage = total > 0 ? (item.value / total) * 100 : 0;
          return (
            <div 
              key={idx} 
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
              style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '8px', 
                fontSize: '0.75rem',
                cursor: 'pointer',
                opacity: hoveredIndex === null || hoveredIndex === idx ? 1 : 0.6,
                transition: 'opacity 0.15s ease'
              }}
            >
              <div style={{ 
                width: '10px', 
                height: '10px', 
                borderRadius: '50%', 
                backgroundColor: colors[idx % colors.length] 
              }} />
              <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{item.label}</span>
              <span style={{ color: 'var(--text-secondary)' }}>({percentage.toFixed(0)}%)</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
