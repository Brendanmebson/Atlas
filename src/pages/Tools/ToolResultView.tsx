import React from 'react';
import { Alert, Box, Button, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, useTheme } from '@mui/material';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatValue } from '../../tools/format';
import type { Format, ToolChart, ToolHeadline, ToolResult, ToolRow, ToolTable } from '../../tools/types';

const SERIES_COLORS = ['#2348e8', '#16a34a', '#f4c53d', '#dc2626', '#6c63f6'];

const toneColor = (tone: ToolRow['tone']): string => (tone === 'gain' ? 'success.main' : tone === 'loss' ? 'error.main' : 'text.primary');

const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

const axisTick = (value: number, format: Format): string => {
  if (format === 'percent' || format === 'share') return `${value}%`;
  return compact.format(value);
};

const csvCell = (cell: string | number): string => {
  const text = String(cell);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const tableCell = (cell: string | number, format?: Format): string => (typeof cell === 'number' && format ? formatValue(cell, format) : String(cell));

export const resultToText = (title: string, result: ToolResult): string => {
  const lines = [title];
  if (result.headline) lines.push(`${result.headline.label}: ${formatValue(result.headline.value, result.headline.format)}`);
  result.rows.forEach((item) => lines.push(`${item.label}: ${formatValue(item.value, item.format)}`));
  result.insights?.forEach((line) => lines.push(`- ${line}`));
  result.tables?.forEach((table) => {
    lines.push('', table.title, table.columns.map((c) => c.label).join(' | '));
    table.rows.forEach((cells) => lines.push(cells.map((cell, k) => tableCell(cell, table.columns[k]?.format)).join(' | ')));
  });
  return lines.join('\n');
};

export const resultToCsv = (result: ToolResult): string => {
  const lines: string[] = ['Result,Value'];
  result.rows.forEach((item) => lines.push(`${csvCell(item.label)},${item.value}`));
  result.tables?.forEach((table) => {
    lines.push('', csvCell(table.title), table.columns.map((c) => csvCell(c.label)).join(','));
    table.rows.forEach((cells) => lines.push(cells.map(csvCell).join(',')));
  });
  return lines.join('\n');
};

const chartData = (chart: ToolChart): Record<string, string | number>[] => {
  const first = chart.series[0];
  if (!first) return [];
  return first.points.map((point, index) => {
    const entry: Record<string, string | number> = { x: point.x };
    chart.series.forEach((series) => { entry[series.name] = series.points[index]?.y ?? 0; });
    return entry;
  });
};

const ChartCard: React.FC<{ chart: ToolChart }> = ({ chart }) => {
  const theme = useTheme();
  const data = chartData(chart);
  const grid = theme.palette.divider;
  const axisProps = { stroke: theme.palette.text.secondary, fontSize: 12, tickLine: false } as const;
  const common = { data, margin: { top: 8, right: 12, left: 0, bottom: chart.xLabel ? 18 : 0 } };
  const shared = [
    <CartesianGrid key="g" stroke={grid} vertical={false} />,
    <XAxis key="x" dataKey="x" {...axisProps} label={chart.xLabel ? { value: chart.xLabel, position: 'insideBottom', offset: -10, fontSize: 12, fill: theme.palette.text.secondary } : undefined} />,
    <YAxis key="y" {...axisProps} width={56} tickFormatter={(v: number) => axisTick(v, chart.yFormat)} />,
    <Tooltip key="t" formatter={(v: number) => formatValue(v, chart.yFormat)} contentStyle={{ borderRadius: 12, border: `1px solid ${grid}` }} />,
    chart.series.length > 1 ? <Legend key="l" iconType="circle" wrapperStyle={{ fontSize: 12 }} /> : null,
  ];

  const body = chart.kind === 'bar' ? (
    <BarChart {...common}>
      {shared}
      {chart.series.map((s, k) => <Bar key={s.name} dataKey={s.name} fill={SERIES_COLORS[k % SERIES_COLORS.length]} radius={chart.stacked ? 0 : [6, 6, 0, 0]} stackId={chart.stacked ? 'a' : undefined} />)}
    </BarChart>
  ) : chart.kind === 'area' ? (
    <AreaChart {...common}>
      {shared}
      {chart.series.map((s, k) => <Area key={s.name} type="monotone" dataKey={s.name} stroke={SERIES_COLORS[k % SERIES_COLORS.length]} fill={SERIES_COLORS[k % SERIES_COLORS.length]} fillOpacity={0.14} strokeWidth={2} />)}
    </AreaChart>
  ) : (
    <LineChart {...common}>
      {shared}
      {chart.series.map((s, k) => <Line key={s.name} type="monotone" dataKey={s.name} stroke={SERIES_COLORS[k % SERIES_COLORS.length]} strokeWidth={2} dot={false} />)}
    </LineChart>
  );

  return (
    <Paper variant="outlined" sx={{ p: 2.5, breakInside: 'avoid' }}>
      <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1 }}>{chart.title}</Typography>
      <Box sx={{ height: 300 }}>
        <ResponsiveContainer width="100%" height="100%">{body}</ResponsiveContainer>
      </Box>
    </Paper>
  );
};

const TableCard: React.FC<{ table: ToolTable }> = ({ table }) => (
  <Paper variant="outlined" sx={{ p: 2.5, breakInside: 'avoid' }}>
    <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1 }}>{table.title}</Typography>
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            {table.columns.map((column, k) => <TableCell key={column.label} align={k === 0 ? 'left' : 'right'} sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{column.label}</TableCell>)}
          </TableRow>
        </TableHead>
        <TableBody>
          {table.rows.map((cells, r) => (
            <TableRow key={r} hover>
              {cells.map((cell, k) => {
                const column = table.columns[k];
                const tone = column?.tone && typeof cell === 'number' ? (cell > 0 ? 'gain' : cell < 0 ? 'loss' : undefined) : undefined;
                return (
                  <TableCell key={k} align={k === 0 ? 'left' : 'right'} sx={{ whiteSpace: 'nowrap', color: toneColor(tone), fontVariantNumeric: 'tabular-nums' }}>
                    {tableCell(cell, column?.format)}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  </Paper>
);

const Headline: React.FC<{ headline: ToolHeadline }> = ({ headline }) => (
  <Paper variant="outlined" sx={{ p: { xs: 2.5, md: 3 } }}>
    <Typography variant="body2" color="text.secondary">{headline.label}</Typography>
    <Typography sx={{ fontSize: { xs: 34, md: 44 }, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1.15, color: toneColor(headline.tone), fontVariantNumeric: 'tabular-nums', wordBreak: 'break-word' }}>
      {formatValue(headline.value, headline.format)}
    </Typography>
    {headline.caption && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{headline.caption}</Typography>}
  </Paper>
);

interface ResultViewProps {
  title: string;
  result: ToolResult;
}

export const ToolResultView: React.FC<ResultViewProps> = ({ title, result }) => {
  const [copied, setCopied] = React.useState(false);

  if (result.problem) return <Alert severity="warning">{result.problem}</Alert>;

  const headline: ToolHeadline | undefined = result.headline ?? (result.rows[0] ? { label: result.rows[0].label, value: result.rows[0].value, format: result.rows[0].format, tone: result.rows[0].tone } : undefined);
  const showRows = result.headline ? result.rows.length > 0 : result.rows.length > 1;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(resultToText(title, result));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch { /* clipboard unavailable */ }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([resultToCsv(result)], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Stack spacing={2.5}>
      {(headline || (result.insights && result.insights.length > 0)) && (
        <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', md: headline && result.insights?.length ? 'minmax(280px, 420px) minmax(0, 1fr)' : '1fr' }, alignItems: 'stretch' }}>
          {headline && <Headline headline={headline} />}
          {result.insights && result.insights.length > 0 && (
            <Paper variant="outlined" sx={{ p: 2.5 }}>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1 }}>What this means</Typography>
              <Stack component="ul" spacing={1} sx={{ m: 0, pl: 2.5 }}>
                {result.insights.map((line) => <Typography component="li" key={line} variant="body2">{line}</Typography>)}
              </Stack>
            </Paper>
          )}
        </Box>
      )}

      {showRows && (
        <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))', xl: 'repeat(auto-fit, minmax(200px, 1fr))' } }}>
          {result.rows.map((item) => (
            <Paper key={item.label} variant="outlined" sx={{ p: 2 }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', minHeight: 32, lineHeight: 1.3 }}>{item.label}</Typography>
              <Typography sx={{ mt: 0.5, fontSize: 20, fontWeight: 600, letterSpacing: '-0.02em', color: toneColor(item.tone), fontVariantNumeric: 'tabular-nums', wordBreak: 'break-word' }}>
                {formatValue(item.value, item.format)}
              </Typography>
            </Paper>
          ))}
        </Box>
      )}

      {result.charts && result.charts.length > 0 && (
        <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 520px), 1fr))' }}>
          {result.charts.map((chart) => <ChartCard key={chart.title} chart={chart} />)}
        </Box>
      )}
      {result.tables?.map((table) => <TableCard key={table.title} table={table} />)}

      {result.note && <Typography variant="caption" color="text.secondary">{result.note}</Typography>}

      <Stack direction="row" spacing={1} className="tracker-noprint" flexWrap="wrap" useFlexGap>
        <Button size="small" variant="outlined" onClick={copy}>{copied ? 'Copied' : 'Copy summary'}</Button>
        <Button size="small" variant="outlined" onClick={download}>Download CSV</Button>
        <Button size="small" variant="outlined" onClick={() => window.print()}>Print or save as PDF</Button>
      </Stack>
    </Stack>
  );
};
