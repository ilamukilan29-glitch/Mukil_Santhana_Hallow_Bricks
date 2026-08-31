import React, { useState } from 'react';

/**
 * Reusable Premium Custom SVG Chart Component
 * Supports:
 * - 'line': Curved line chart with gradient fill and hover points
 * - 'bar': Multi-bar chart with rounded corners
 * - 'doughnut': Doughnut chart with tooltips and legend percentages
 */
export const CustomChart = ({ type = 'line', data = [], height = 240 }) => {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center text-slate-400 bg-[#F3FAFC] border border-dashed border-slate-200 rounded-xl" style={{ height }}>
        No data available
      </div>
    );
  }

  // Formatting utility for Rupee values
  const formatRupee = (value) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(value);
  };

  // 1. DOUGHNUT CHART RENDERER
  if (type === 'doughnut') {
    const total = data.reduce((acc, curr) => acc + curr.value, 0);
    let accumulatedAngle = 0;

    const slices = data.map((item, idx) => {
      const percentage = total > 0 ? (item.value / total) * 100 : 0;
      const angle = total > 0 ? (item.value / total) * 360 : 0;
      const startAngle = accumulatedAngle;
      accumulatedAngle += angle;

      // Convert polar coordinates to Cartesian for SVG path
      const polarToCartesian = (centerX, centerY, radius, angleInDegrees) => {
        const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
        return {
          x: centerX + radius * Math.cos(angleInRadians),
          y: centerY + radius * Math.sin(angleInRadians),
        };
      };

      const describeArc = (x, y, radius, startAngle, endAngle) => {
        const start = polarToCartesian(x, y, radius, endAngle);
        const end = polarToCartesian(x, y, radius, startAngle);
        const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
        return [
          'M', start.x, start.y,
          'A', radius, radius, 0, largeArcFlag, 0, end.x, end.y
        ].join(' ');
      };

      // We'll draw an arc. A doughnut arc is an arc with high stroke-width
      const radius = 60;
      const cx = 80;
      const cy = 80;

      // Calculate mid angle for tooltips or offsets
      const midAngle = startAngle + angle / 2;
      const isHovered = hoveredIdx === idx;
      const strokeWidth = isHovered ? 26 : 20;
      const activeRadius = isHovered ? 62 : 60;

      // Special case for 100% slice
      let pathData = '';
      if (angle >= 359.9) {
        pathData = `M ${cx} ${cy - activeRadius} A ${activeRadius} ${activeRadius} 0 1 1 ${cx - 0.01} ${cy - activeRadius}`;
      } else {
        pathData = describeArc(cx, cy, activeRadius, startAngle, accumulatedAngle);
      }

      return {
        pathData,
        color: item.color || '#15566D',
        label: item.label,
        value: item.value,
        percentage,
        strokeWidth,
        isHovered
      };
    });

    return (
      <div className="flex flex-col md:flex-row items-center justify-between gap-6 w-full py-4">
        {/* Doughnut SVG */}
        <div className="relative w-40 h-40 flex-shrink-0">
          <svg viewBox="0 0 160 160" className="w-full h-full transform -rotate-90">
            {slices.map((slice, idx) => (
              <path
                key={idx}
                d={slice.pathData}
                fill="none"
                stroke={slice.color}
                strokeWidth={slice.strokeWidth}
                className="transition-all duration-200 cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            {hoveredIdx !== null ? (
              <>
                <span className="text-xs font-medium text-slate-500 truncate max-w-[100px]">
                  {data[hoveredIdx].label}
                </span>
                <span className="text-sm font-semibold text-slate-800">
                  {formatRupee(data[hoveredIdx].value)}
                </span>
                <span className="text-2xs text-[#15566D] font-bold">
                  {((data[hoveredIdx].value / (total || 1)) * 100).toFixed(1)}%
                </span>
              </>
            ) : (
              <>
                <span className="text-2xs text-slate-400 uppercase font-bold tracking-wider">Total</span>
                <span className="text-lg font-bold text-[#15566D]">{formatRupee(total)}</span>
              </>
            )}
          </div>
        </div>

        {/* Legend */}
        <div className="grid grid-cols-2 md:grid-cols-1 gap-2 flex-grow max-h-[160px] overflow-y-auto w-full">
          {slices.map((slice, idx) => (
            <div
              key={idx}
              className={`flex items-center gap-3 p-1.5 rounded-lg transition-colors cursor-pointer ${hoveredIdx === idx ? 'bg-[#E6F4F7]' : 'hover:bg-[#F5FAFC]'
                }`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <div
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: slice.color }}
              />
              <div className="flex items-center justify-between flex-grow text-xs min-w-0">
                <span className="text-slate-600 font-medium truncate mr-2">{slice.label}</span>
                <span className="text-slate-800 font-bold whitespace-nowrap">
                  {formatRupee(slice.value)} <span className="text-slate-400 font-normal text-[10px]">({slice.percentage.toFixed(0)}%)</span>
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 2. LINE OR BAR CHART RENDERER
  const padding = { top: 18, right: 20, bottom: 40, left: 56 };
  const chartWidth = 500;
  const chartHeight = height;

  const safeValues = data.map(d => Number(d.value) || 0);
  const maxVal = Math.max(...safeValues, 100);
  const roundedMax = Math.ceil(maxVal / 100) * 100;

  const getX = (index) => {
    const slotWidth = (chartWidth - padding.left - padding.right) / Math.max(data.length, 1);
    return padding.left + slotWidth * index + slotWidth / 2;
  };

  const getY = (value) => {
    const usableHeight = chartHeight - padding.top - padding.bottom;
    if (roundedMax <= 0) return chartHeight - padding.bottom;
    return chartHeight - padding.bottom - (value / roundedMax) * usableHeight;
  };

  // Generate grid values
  const gridLinesCount = 4;
  const gridValues = Array.from({ length: gridLinesCount + 1 }, (_, i) => (roundedMax / gridLinesCount) * i);

  // Line drawing paths
  let linePath = '';
  let areaPath = '';

  if (type === 'line') {
    const points = data.map((d, i) => ({ x: getX(i), y: getY(d.value) }));
    if (points.length > 0) {
      // Create curved path using Catmull-Rom or simple Bezier curves for a premium look
      linePath = `M ${points[0].x} ${points[0].y}`;
      for (let i = 0; i < points.length - 1; i++) {
        const curr = points[i];
        const next = points[i + 1];
        const cpX1 = curr.x + (next.x - curr.x) / 3;
        const cpY1 = curr.y;
        const cpX2 = curr.x + (2 * (next.x - curr.x)) / 3;
        const cpY2 = next.y;
        linePath += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${next.x} ${next.y}`;
      }

      // Add closed area for bottom gradient fill
      areaPath = `${linePath} L ${points[points.length - 1].x} ${chartHeight - padding.bottom} L ${points[0].x} ${chartHeight - padding.bottom} Z`;
    }
  }

  // Formatting helpers for Y axis
  const formatYValue = (val) => {
    if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
    if (val >= 1000) return `₹${(val / 1000).toFixed(0)}k`;
    return `₹${val}`;
  };

  return (
    <div className="relative w-full overflow-x-auto select-none rounded-xl bg-white p-2">
      <svg
        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
        className="w-full min-w-[450px] overflow-visible"
        style={{ height }}
      >
        <defs>
          <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#15566D" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#15566D" stopOpacity="0.04" />
          </linearGradient>
          <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2b7b93" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#15566D" stopOpacity="0.98" />
          </linearGradient>
        </defs>

        {/* Y-Axis Grid Lines & Labels */}
        {gridValues.map((val, idx) => {
          const y = getY(val);
          return (
            <g key={idx} className="opacity-75">
              <line
                x1={padding.left}
                y1={y}
                x2={chartWidth - padding.right}
                y2={y}
                stroke="#e2e8f0"
                strokeWidth={idx === 0 ? "1.5" : "1"}
                strokeDasharray={idx === 0 ? "0" : "3 3"}
              />
              <text
                x={padding.left - 8}
                y={y + 4}
                textAnchor="end"
                className="text-[10px] fill-slate-400 font-medium"
              >
                {formatYValue(val)}
              </text>
            </g>
          );
        })}

        {/* X-Axis Labels */}
        {data.map((d, i) => {
          const x = getX(i);
          return (
            <text
              key={i}
              x={x}
              y={chartHeight - 12}
              textAnchor="middle"
              className="text-[10px] fill-slate-400 font-medium"
            >
              {d.label}
            </text>
          );
        })}

        {/* 2a. LINE CHART CONTENT */}
        {type === 'line' && (
          <>
            {/* Gradient Area Fill */}
            <path d={areaPath} fill="url(#chartGradient)" />

            {/* Line Path */}
            <path
              d={linePath}
              fill="none"
              stroke="#15566D"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-all duration-300 drop-shadow-sm"
            />

            {/* Interactive Nodes */}
            {data.map((d, i) => {
              const x = getX(i);
              const y = getY(d.value);
              const isHovered = hoveredIdx === i;

              return (
                <g key={i} className="cursor-pointer">
                  {/* Invisible hit-box */}
                  <circle
                    cx={x}
                    cy={y}
                    r="12"
                    fill="transparent"
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r={isHovered ? "6" : "4"}
                    fill="#ffffff"
                    stroke="#15566D"
                    strokeWidth={isHovered ? "3.5" : "2"}
                    className="transition-all duration-150 pointer-events-none"
                  />
                </g>
              );
            })}
          </>
        )}

        {/* 2b. BAR CHART CONTENT */}
        {type === 'bar' && (
          <g>
            {data.map((d, i) => {
              const x = getX(i);
              const y = getY(d.value);
              const slotWidth = (chartWidth - padding.left - padding.right) / Math.max(data.length, 1);
              const barWidth = Math.min(Math.max(18, slotWidth * 0.62), 44);
              const isHovered = hoveredIdx === i;

              const rx = x - barWidth / 2;
              const ry = y;
              const rWidth = barWidth;
              const rHeight = Math.max(chartHeight - padding.bottom - y, 2);

              return (
                <g
                  key={i}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  <rect
                    x={rx}
                    y={ry}
                    width={rWidth}
                    height={rHeight}
                    fill={isHovered ? '#0F4558' : 'url(#barGradient)'}
                    rx={Math.min(rWidth / 2, 6)}
                    className="transition-all duration-200 shadow-sm"
                  />
                </g>
              );
            })}
          </g>
        )}
      </svg>

      {/* Floating Tooltip HTML Overlay */}
      {hoveredIdx !== null && (
        <div
          className="absolute z-10 p-2.5 bg-white/95 border border-slate-200 rounded-lg shadow-lg pointer-events-none text-xs flex flex-col gap-1 transition-all duration-150"
          style={{
            left: `${Math.min(getX(hoveredIdx) + 10, chartWidth - 140)}px`,
            top: `${Math.max(getY(data[hoveredIdx].value) - 60, 10)}px`
          }}
        >
          <span className="font-semibold text-slate-700">{data[hoveredIdx].label}</span>
          <div className="flex items-center gap-1.5 font-bold text-[#15566D]">
            <span>{type === 'line' || data[hoveredIdx].label.includes('Salary') || data[hoveredIdx].label.includes('Rent') ? formatRupee(data[hoveredIdx].value) : `${data[hoveredIdx].value.toLocaleString()} Units`}</span>
          </div>
        </div>
      )}
    </div>
  );
};