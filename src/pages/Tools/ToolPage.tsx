import React, { useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import { Alert, Box, Button, Chip, MenuItem, Paper, Slider, Stack, TextField, Typography } from '@mui/material';
import { hasCoinFill, templateLabels, type FillSuccess } from '../../tools/autofill';
import { FREE_COMPUTE } from '../../tools/free';
import { findTool } from '../../tools/definitions';
import type { ToolField, ToolInputs, ToolMeta, ToolResult } from '../../tools/types';
import { CoinPicker, TrackerFiller } from './ToolFillers';
import { SavedRuns } from './SavedRuns';
import { ToolResultView } from './ToolResultView';
import { clearSession, defaultsOf, encodeShare, headlineOf, loadRuns, loadSession, saveRuns, saveSession, type SavedRun } from './toolState';


const toNumbers = (inputs: Record<string, string>): ToolInputs =>
  Object.fromEntries(Object.entries(inputs).map(([key, text]) => [key, text.trim() === '' ? Number.NaN : Number(text)]));

const sliderStep = (field: ToolField): number => {
  if (field.step) return field.step;
  const [low, high] = field.range ?? [0, 100];
  return Number(((high - low) / 200).toPrecision(1)) || 1;
};

interface FieldSection { title?: string; fields: ToolField[] }

/** Splits the fields into sections at each field that carries a group heading. */
const sectionsOf = (fields: ToolField[]): FieldSection[] => {
  const sections: FieldSection[] = [];
  fields.forEach((field) => {
    const last = sections[sections.length - 1];
    if (field.group || !last) sections.push({ title: field.group, fields: [field] });
    else last.fields.push(field);
  });
  return sections;
};

interface FieldInputProps {
  field: ToolField;
  label: string;
  text: string;
  onChange: (text: string) => void;
}

const FieldInput: React.FC<FieldInputProps> = ({ field, label, text, onChange }) => {
  if (field.options) {
    return (
      <TextField select size="small" label={label} value={text} onChange={(e) => onChange(e.target.value)} helperText={field.help}>
        {field.options.map((option) => <MenuItem key={option.value} value={String(option.value)}>{option.label}</MenuItem>)}
      </TextField>
    );
  }

  const parsed = Number(text);
  const [low, high] = field.range ?? [0, 0];
  const sliderValue = Number.isFinite(parsed) && text.trim() !== '' ? Math.min(high, Math.max(low, parsed)) : low;

  return (
    <Box>
      <TextField
        fullWidth
        size="small"
        label={label}
        type="number"
        value={text}
        onChange={(e) => onChange(e.target.value)}
        inputProps={{ min: field.min, max: field.max, step: field.step ?? 'any' }}
        helperText={field.help}
      />
      {field.range && (
        <Slider
          size="small"
          aria-label={label}
          value={sliderValue}
          min={low}
          max={high}
          step={sliderStep(field)}
          onChange={(_, next) => onChange(String(Array.isArray(next) ? next[0] : next))}
          sx={{ mt: 0.5, mx: 0.5, width: 'calc(100% - 8px)' }}
        />
      )}
    </Box>
  );
};

const ToolWorkspace: React.FC<{ tool: ToolMeta }> = ({ tool }) => {
  const initial = useMemo(() => loadSession(tool, new URLSearchParams(window.location.search).get('s')), [tool]);
  const [inputs, setInputs] = useState<Record<string, string>>(initial.inputs);
  const [labels, setLabels] = useState<Record<string, string>>(initial.labels);
  const [runs, setRuns] = useState<SavedRun[]>(() => loadRuns(tool.id));
  const [linkCopied, setLinkCopied] = useState(false);
  const [coinSymbols, setCoinSymbols] = useState<string[]>([]);

  const coinLabels = useMemo(() => templateLabels(tool, coinSymbols), [tool, coinSymbols]);

  const freeResult = useMemo<ToolResult | null>(() => {
    const compute = FREE_COMPUTE[tool.id];
    return compute ? compute(toNumbers(inputs), coinSymbols) : null;
  }, [tool, inputs, coinSymbols]);

  useEffect(() => { saveSession(tool.id, { inputs, labels }); }, [tool.id, inputs, labels]);

  const result = freeResult;
  const current = result ? headlineOf(result) : null;

  const setField = (name: string, text: string) => setInputs((prev) => ({ ...prev, [name]: text }));
  const applyNumbers = (values: Record<string, number>) =>
    setInputs((prev) => ({ ...prev, ...Object.fromEntries(Object.entries(values).map(([key, v]) => [key, String(v)])) }));
  const applyFill = (fill: FillSuccess) => {
    applyNumbers(fill.values);
    setLabels((prev) => ({ ...prev, ...fill.labels }));
  };

  const reset = () => {
    setInputs(defaultsOf(tool));
    setLabels({});
    clearSession(tool.id);
  };

  const saveRun = () => {
    if (!current) return;
    const next: SavedRun = {
      id: `${Date.now()}`,
      name: `Run ${runs.length + 1}`,
      inputs,
      labels,
      headlineLabel: current.label,
      headlineValue: current.value,
      format: current.format,
    };
    const updated = [...runs, next];
    setRuns(updated);
    saveRuns(tool.id, updated);
  };

  const loadRun = (run: SavedRun) => { setInputs(run.inputs); setLabels(run.labels); };

  const deleteRun = (id: string) => {
    const updated = runs.filter((run) => run.id !== id);
    setRuns(updated);
    saveRuns(tool.id, updated);
  };

  const copyLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}?s=${encodeURIComponent(encodeShare(tool, inputs))}`;
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 1800);
    } catch { /* clipboard unavailable */ }
  };

  const sections = sectionsOf(tool.fields);

  return (
    <Stack spacing={3} sx={{ p: { xs: 2, md: 3 }, width: '100%' }}>
      <Box>
        <RouterLink to="/home">Home</RouterLink>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1 }}>
          <Typography variant="h5" fontWeight={600}>{tool.name}</Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 820 }}>{tool.description}</Typography>
      </Box>

      <Paper variant="outlined" className="tracker-noprint" sx={{ p: { xs: 2, md: 3 } }}>
        <Stack spacing={3}>
          {(hasCoinFill(tool) || tool.tracker || (tool.presets && tool.presets.length > 0)) && (
            <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', alignItems: 'start' }}>
              {hasCoinFill(tool) && <CoinPicker tool={tool} onFill={applyNumbers} onPick={(slot, coin) => setCoinSymbols((prev) => { const next = [...prev]; next[slot] = coin ? coin.symbol.toUpperCase() : ''; return next; })} />}
              {tool.tracker && <TrackerFiller tool={tool} onFill={applyFill} />}
              {tool.presets && tool.presets.length > 0 && (
                <Box>
                  <Typography variant="caption" color="text.secondary">Try an example</Typography>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 0.75 }}>
                    {tool.presets.map((preset) => (
                      <Chip key={preset.label} size="small" variant="outlined" label={preset.label} onClick={() => { applyNumbers(preset.values); setLabels({}); }} />
                    ))}
                  </Stack>
                </Box>
              )}
            </Box>
          )}

          {sections.map((section) => (
            <Box key={section.title ?? 'main'}>
              {section.title && <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1.5 }}>{section.title}</Typography>}
              <Box sx={{ display: 'grid', gap: 2.5, columnGap: 3, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))' }}>
                {section.fields.map((field) => (
                  <FieldInput key={field.name} field={field} label={labels[field.name] ?? coinLabels[field.name] ?? field.label} text={inputs[field.name] ?? ''} onChange={(text) => setField(field.name, text)} />
                ))}
              </Box>
            </Box>
          ))}

          <Stack direction="row" spacing={1} justifyContent="space-between">
            <Button size="small" onClick={reset}>Reset</Button>
            <Button size="small" onClick={copyLink}>{linkCopied ? 'Link copied' : 'Copy link to these inputs'}</Button>
          </Stack>
        </Stack>
      </Paper>

      <SavedRuns runs={runs} current={current} onSave={saveRun} onLoad={loadRun} onDelete={deleteRun} />

      <Box>
        {result
          ? <ToolResultView title={tool.name} result={result} />
          : <Alert severity="info">Check your inputs. Some values are missing or out of range.</Alert>}
      </Box>
    </Stack>
  );
};

const ToolPage: React.FC = () => {
  const { toolId = '' } = useParams();
  const tool = findTool(toolId);

  if (!tool) {
    return (
      <Stack spacing={2} sx={{ p: 3 }}>
        <Typography variant="h5">Tool not found</Typography>
        <RouterLink to="/home">Back to home</RouterLink>
      </Stack>
    );
  }

  return <ToolWorkspace key={tool.id} tool={tool} />;
};

export default ToolPage;
