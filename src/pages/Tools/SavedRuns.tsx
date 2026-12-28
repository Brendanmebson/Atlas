import React from 'react';
import { Box, Button, IconButton, Paper, Stack, Typography } from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { formatValue } from '../../tools/format';
import type { Format } from '../../tools/types';
import { MAX_SAVED_RUNS, type SavedRun } from './toolState';

interface SavedRunsProps {
  runs: SavedRun[];
  current: { label: string; value: number; format: Format } | null;
  onSave: () => void;
  onLoad: (run: SavedRun) => void;
  onDelete: (id: string) => void;
}

const deltaText = (run: SavedRun, current: SavedRunsProps['current']): string | null => {
  if (!current || current.format !== run.format || current.label !== run.headlineLabel) return null;
  const diff = current.value - run.headlineValue;
  if (Math.abs(diff) < 1e-9) return 'Same as now';
  return `Now ${diff > 0 ? '+' : '−'}${formatValue(Math.abs(diff), run.format === 'percent' ? 'share' : run.format)} vs this`;
};

/** Snapshots of this tool's inputs, so two plans can be compared side by side. */
export const SavedRuns: React.FC<SavedRunsProps> = ({ runs, current, onSave, onLoad, onDelete }) => (
  <Paper variant="outlined" className="tracker-noprint" sx={{ p: 2.5 }}>
    <Stack spacing={1.5}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="subtitle2" fontWeight={600}>Saved runs</Typography>
        <Button size="small" variant="outlined" onClick={onSave} disabled={!current || runs.length >= MAX_SAVED_RUNS}>Save this run</Button>
      </Stack>
      {runs.length === 0 && <Typography variant="caption" color="text.secondary">Save a run, change a few inputs, and compare the two. Up to {MAX_SAVED_RUNS} are kept on this device.</Typography>}
      {runs.map((run) => {
        const delta = deltaText(run, current);
        return (
          <Stack key={run.id} direction="row" spacing={1} alignItems="center" justifyContent="space-between">
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" fontWeight={600} noWrap>{run.name}</Typography>
              <Typography variant="caption" color="text.secondary" noWrap component="div">
                {formatValue(run.headlineValue, run.format)}{delta ? ` · ${delta}` : ''}
              </Typography>
            </Box>
            <Stack direction="row" spacing={0.5} alignItems="center">
              <Button size="small" onClick={() => onLoad(run)}>Load</Button>
              <IconButton size="small" aria-label={`Delete ${run.name}`} onClick={() => onDelete(run.id)}><DeleteOutlineIcon fontSize="small" /></IconButton>
            </Stack>
          </Stack>
        );
      })}
    </Stack>
  </Paper>
);
