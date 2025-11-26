import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Circle, G, Line } from 'react-native-svg';

/* UsageLineChart
   props:
     data: [{ xLabel: string, value: number }]
     height: number (default 140)
     color: stroke color
   Renders a smooth-ish polyline (no bezier smoothing yet) with points.
*/

const UsageLineChart = ({ data = [], height = 140, color = '#1976D2' }) => {
  if (!data.length) {
    return <Text style={{ color: '#888' }}>No data</Text>;
  }

  const { pathD, points, yTicks, maxY } = useMemo(() => {
    const values = data.map(d => d.value);
    const maxY = Math.max(...values, 1);
    const paddingX = 20;
    const paddingY = 16;
    const width = Math.max(data.length * 50, 260); // dynamic width
    const innerH = height - paddingY * 2;
    const stepX = (width - paddingX * 2) / (data.length - 1 || 1);

    const scaleY = (v) => innerH - (v / maxY) * innerH + paddingY;
    const scaleX = (i) => paddingX + i * stepX;

    let d = '';
    const pts = data.map((dObj, i) => {
      const x = scaleX(i);
      const y = scaleY(dObj.value);
      d += i === 0 ? `M${x},${y}` : ` L${x},${y}`;
      return { x, y, label: dObj.xLabel, value: dObj.value };
    });

    // y ticks at 0, 25%, 50%, 75%, 100%
    const yTicks = [0, 0.25, 0.5, 0.75, 1].map(r => ({ r, y: scaleY(maxY * r), val: Math.round(maxY * r) }));

    return { pathD: d, points: pts, yTicks, maxY, width };
  }, [data, height]);

  const chartWidth = Math.max(points.length * 50, 260);

  return (
    <View style={{ width: chartWidth }}>
      <Svg width={chartWidth} height={height}>
        {/* Grid lines */}
        {yTicks.map((t, idx) => (
          <Line key={idx} x1={0} x2={chartWidth} y1={t.y} y2={t.y} stroke="#ccc" strokeDasharray="4 6" strokeWidth={1} />
        ))}
        {/* Axis (left & bottom) */}
        <Line x1={0} x2={0} y1={0} y2={height} stroke="#555" strokeWidth={2} />
        <Line x1={0} x2={chartWidth} y1={height - 2} y2={height - 2} stroke="#555" strokeWidth={2} />
        <Path d={pathD} fill="none" stroke={color} strokeWidth={3} />
        <G>
          {points.map((p, idx) => (
            <G key={idx}>
              <Circle cx={p.x} cy={p.y} r={5} fill={color} stroke="#fff" strokeWidth={2} />
            </G>
          ))}
        </G>
      </Svg>
      {/* X Labels */}
      <View style={styles.xLabelsRow}>
        {points.map((p, idx) => (
          <Text style={styles.xLabel} key={idx}>{p.label}</Text>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  xLabelsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  xLabel: { fontSize: 10, color: '#555', flex: 1, textAlign: 'center' }
});

export default UsageLineChart;
