'use client';

import { useEffect, useRef, useState } from 'react';
import { createChart, IChartApi, ISeriesApi, CrosshairMode, Time, CandlestickSeries, LineSeries } from 'lightweight-charts';
import { DrawingData } from '@/types';

interface TradingChartProps {
  onDrawingComplete?: (drawing: DrawingData) => void;
}

export function TradingChart({ onDrawingComplete }: TradingChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const horizontalLineRef = useRef<ISeriesApi<'Line'> | null>(null);
  const trendlineRef = useRef<ISeriesApi<'Line'> | null>(null);
  
  const [drawingMode, setDrawingMode] = useState<'none' | 'horizontal' | 'trendline'>('none');
  const [drawingPoints, setDrawingPoints] = useState<Array<{ time: Time; price: number }>>([]);

  // Initialize chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    let isMounted = true;

    // Ensure container has dimensions
    if (chartContainerRef.current.clientWidth === 0) {
      // Wait for next frame if container isn't ready
      requestAnimationFrame(() => {
        if (!chartContainerRef.current) return;
        initializeChart();
      });
      return () => {
        isMounted = false;
      };
    }

    initializeChart();

    function initializeChart() {
      if (!chartContainerRef.current) return;

      const chart = createChart(chartContainerRef.current, {
        width: chartContainerRef.current.clientWidth || 800,
        height: 500,
        layout: {
          background: { color: '#0d1117' },
          textColor: '#c9d1d9',
        },
        grid: {
          vertLines: { color: '#21262d' },
          horzLines: { color: '#21262d' },
        },
        crosshair: { mode: CrosshairMode.Normal },
        rightPriceScale: { borderColor: '#30363d' },
        timeScale: { borderColor: '#30363d', timeVisible: true },
      });

      if (!chart) {
        console.error('Chart initialization failed');
        return;
      }

      chartRef.current = chart;

      // Use addSeries with CandlestickSeries definition (v5 API)
      const candleSeries = chart.addSeries(CandlestickSeries, {
        upColor: '#26a69a',
        downColor: '#ef5350',
        borderVisible: false,
        wickUpColor: '#26a69a',
        wickDownColor: '#ef5350',
      });

      candleSeriesRef.current = candleSeries;

      // Load OHLCV data from Next.js API route (proxies CoinGecko to avoid CORS)
      fetch('/api/chart-data?days=7&vs_currency=usd')
        .then(async (res) => {
          if (!res.ok) {
            const errorData = await res.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP ${res.status}`);
          }
          return res.json();
        })
        .then((data) => {
          // Check if component is still mounted and refs are valid
          if (!isMounted || !candleSeriesRef.current || !chartRef.current) {
            return;
          }
          
          if (!data || !data.candles || !Array.isArray(data.candles)) {
            throw new Error('Invalid chart data format');
          }
          
          if (data.candles.length === 0) {
            throw new Error('No chart data available');
          }
          
          try {
            // Data is already transformed by the API route
            // Cast time to Time type for lightweight-charts
            const formattedCandles = data.candles.map((candle: any) => ({
              time: candle.time as Time,
              open: candle.open,
              high: candle.high,
              low: candle.low,
              close: candle.close,
            }));
            
            if (candleSeriesRef.current && chartRef.current) {
              candleSeriesRef.current.setData(formattedCandles);
              chartRef.current.timeScale().fitContent();
            }
          } catch (setDataError) {
            console.error('Error setting chart data:', setDataError);
          }
        })
        .catch((error) => {
          if (isMounted) {
            console.error('Failed to load chart data:', error);
            // Component will show empty chart - could add error UI here
          }
        });

      // Handle click for drawing
      chart.subscribeClick((param) => {
        if (drawingMode === 'none' || !param.time || !param.point) return;
        if (!candleSeriesRef.current) return;
        
        const price = candleSeriesRef.current.coordinateToPrice(param.point.y);
        if (price === null) return;
        
        const newPoint = { time: param.time, price };

        if (drawingMode === 'horizontal') {
          if (!chartRef.current) return;
          // Remove previous horizontal line if exists
          if (horizontalLineRef.current) {
            chartRef.current.removeSeries(horizontalLineRef.current);
          }

          // Draw horizontal line
          const lineSeries = chartRef.current.addSeries(LineSeries, {
            color: '#22c55e',
            lineWidth: 2,
            priceLineVisible: false,
            lastValueVisible: false,
          });

          const currentTime = param.time as number;
          const chartTimeScale = chartRef.current.timeScale();
          const visibleRange = chartTimeScale.getVisibleRange();
        
        if (visibleRange) {
          lineSeries.setData([
            { time: visibleRange.from as Time, value: price },
            { time: visibleRange.to as Time, value: price },
          ]);
        }

        horizontalLineRef.current = lineSeries;

        const drawing: DrawingData = {
          id: `hl-${Date.now()}`,
          type: 'horizontal',
          points: [{ time: currentTime, price }],
          style: { color: '#22c55e', lineWidth: 2 },
        };
        
        onDrawingComplete?.(drawing);
        setDrawingMode('none');
        
        } else if (drawingMode === 'trendline') {
          if (!chartRef.current) return;
          const newPoints = [...drawingPoints, newPoint];
          setDrawingPoints(newPoints);
          
          // Remove previous trendline if exists
          if (trendlineRef.current) {
            chartRef.current.removeSeries(trendlineRef.current);
          }

          if (newPoints.length === 1) {
            // First point - just show a marker
            const lineSeries = chartRef.current.addSeries(LineSeries, {
              color: '#f97316',
              lineWidth: 2,
              priceLineVisible: false,
              lastValueVisible: false,
            });
            lineSeries.setData([{ time: newPoint.time, value: newPoint.price }]);
            trendlineRef.current = lineSeries;
          } else if (newPoints.length === 2) {
            // Second point - draw the line
            const [p1, p2] = newPoints;
            const lineSeries = chartRef.current.addSeries(LineSeries, {
              color: '#f97316',
              lineWidth: 2,
              priceLineVisible: false,
              lastValueVisible: false,
            });

            // Extend line beyond visible range
            const chartTimeScale = chartRef.current.timeScale();
            const visibleRange = chartTimeScale.getVisibleRange();
          
          if (visibleRange) {
            const time1 = p1.time as number;
            const time2 = p2.time as number;
            const slope = (p2.price - p1.price) / (time2 - time1);
            
            // Extend to visible range
            const extendedFrom = Math.min(time1, visibleRange.from as number);
            const extendedTo = Math.max(time2, visibleRange.to as number);
            
            const extendedPrice1 = p1.price + slope * (extendedFrom - time1);
            const extendedPrice2 = p2.price + slope * (extendedTo - time2);
            
            lineSeries.setData([
              { time: extendedFrom as Time, value: extendedPrice1 },
              { time: extendedTo as Time, value: extendedPrice2 },
            ]);
          } else {
            lineSeries.setData([
              { time: p1.time, value: p1.price },
              { time: p2.time, value: p2.price },
            ]);
          }

          trendlineRef.current = lineSeries;

          const drawing: DrawingData = {
            id: `tl-${Date.now()}`,
            type: 'trendline',
            points: newPoints.map((p) => ({ 
              time: typeof p.time === 'number' ? p.time : (p.time as any), 
              price: p.price 
            })),
            style: { color: '#f97316', lineWidth: 2 },
          };
          
            onDrawingComplete?.(drawing);
            setDrawingPoints([]);
            setDrawingMode('none');
          }
        }
      });
    }

    const handleResize = () => {
      if (chartContainerRef.current && chartRef.current) {
        chartRef.current.applyOptions({ width: chartContainerRef.current.clientWidth });
      }
    };
    
    window.addEventListener('resize', handleResize);

    return () => {
      isMounted = false; // Mark as unmounted
      window.removeEventListener('resize', handleResize);
      if (chartRef.current) {
        try {
          chartRef.current.remove();
        } catch (error) {
          console.error('Error removing chart:', error);
        }
        chartRef.current = null;
      }
      candleSeriesRef.current = null;
      horizontalLineRef.current = null;
      trendlineRef.current = null;
    };
  }, [drawingMode, drawingPoints, onDrawingComplete]);

  return (
    <div className="relative">
      {/* Drawing Tools */}
      <div className="absolute top-2 left-2 z-10 flex gap-2">
        <button
          onClick={() => {
            setDrawingMode('horizontal');
            setDrawingPoints([]);
            if (horizontalLineRef.current && chartRef.current) {
              chartRef.current.removeSeries(horizontalLineRef.current);
              horizontalLineRef.current = null;
            }
          }}
          className={`px-3 py-1.5 rounded text-sm ${
            drawingMode === 'horizontal' 
              ? 'bg-green-600 text-white' 
              : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
          }`}
        >
          Horizontal Line
        </button>
        <button
          onClick={() => {
            setDrawingMode('trendline');
            setDrawingPoints([]);
            if (trendlineRef.current && chartRef.current) {
              chartRef.current.removeSeries(trendlineRef.current);
              trendlineRef.current = null;
            }
          }}
          className={`px-3 py-1.5 rounded text-sm ${
            drawingMode === 'trendline' 
              ? 'bg-orange-600 text-white' 
              : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
          }`}
        >
          Trendline
        </button>
        {drawingMode !== 'none' && (
          <button
            onClick={() => { 
              setDrawingMode('none'); 
              setDrawingPoints([]);
              if (horizontalLineRef.current && chartRef.current) {
                chartRef.current.removeSeries(horizontalLineRef.current);
                horizontalLineRef.current = null;
              }
              if (trendlineRef.current && chartRef.current) {
                chartRef.current.removeSeries(trendlineRef.current);
                trendlineRef.current = null;
              }
            }}
            className="px-3 py-1.5 rounded text-sm bg-red-600 text-white hover:bg-red-700"
          >
            Cancel
          </button>
        )}
      </div>
      
      {/* Instructions */}
      {drawingMode !== 'none' && (
        <div className="absolute top-2 right-2 z-10 bg-gray-900/90 px-3 py-2 rounded text-sm text-gray-300">
          {drawingMode === 'horizontal' && 'Click on the chart to place horizontal line'}
          {drawingMode === 'trendline' && (
            drawingPoints.length === 0 ? 'Click first point' : 'Click second point'
          )}
        </div>
      )}
      
      <div ref={chartContainerRef} className="w-full" />
    </div>
  );
}

