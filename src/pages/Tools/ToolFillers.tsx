import React, { useMemo, useState } from 'react';
import { Alert, Autocomplete, Box, Button, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import { useCrypto, type CryptoCoin } from '../../contexts/CryptoContext';
import { fillFromCoin, fillHoldings, fillLots, fillPosition, fillStartValue, fillTradingPattern, heldCoins, type FillOutcome, type FillSuccess } from '../../tools/autofill';
import type { ToolMeta } from '../../tools/types';
import { loadEntries } from '../../utils/trackerStorage';

const price = (amount: number): string => amount.toLocaleString('en-US', { maximumFractionDigits: amount < 1 ? 6 : 2 });

interface CoinPickerProps {
  tool: ToolMeta;
  onFill: (values: Record<string, number>) => void;
  /** Tells the page which coin sits in each slot, so results can name the coins. */
  onPick?: (slot: number, coin: CryptoCoin | null) => void;
}

interface SlotPickerProps {
  tool: ToolMeta;
  slot: number;
  label: string;
  onFill: (values: Record<string, number>) => void;
  onPick?: (slot: number, coin: CryptoCoin | null) => void;
}

const SlotPicker: React.FC<SlotPickerProps> = ({ tool, slot, label, onFill, onPick }) => {
  const { coins, loading } = useCrypto();
  const [coin, setCoin] = useState<CryptoCoin | null>(null);

  const choose = (next: CryptoCoin | null) => {
    setCoin(next);
    onPick?.(slot, next);
    if (next) onFill(fillFromCoin(tool, next, slot, coins));
  };

  const change = coin?.price_change_percentage_24h ?? 0;

  return (
    <Stack spacing={0.75}>
      <Autocomplete
        size="small"
        options={coins}
        value={coin}
        loading={loading}
        onChange={(_, next) => choose(next)}
        getOptionLabel={(option) => `${option.name} (${option.symbol.toUpperCase()})`}
        isOptionEqualToValue={(a, b) => a.id === b.id}
        renderOption={(props, option) => (
          <li {...props} key={option.id}>
            <img src={option.image} alt="" width={22} height={22} style={{ borderRadius: '50%', marginRight: 10 }} />
            {option.name}
            <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>{option.symbol.toUpperCase()}</Typography>
            <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 'auto', pl: 2 }}>{price(option.current_price)}</Typography>
          </li>
        )}
        renderInput={(params) => (
          <TextField
            {...params}
            label={label}
            placeholder="Search Bitcoin, Ethereum…"
            InputProps={{
              ...params.InputProps,
              startAdornment: coin ? (
                <>
                  <img src={coin.image} alt="" width={22} height={22} style={{ borderRadius: '50%', marginLeft: 4, marginRight: 4 }} />
                  {params.InputProps.startAdornment}
                </>
              ) : params.InputProps.startAdornment,
            }}
          />
        )}
      />
      {coin && (
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
          <Typography variant="caption" color="text.secondary">
            Live price {price(coin.current_price)}
            {' '}
            <Typography component="span" variant="caption" sx={{ color: change >= 0 ? 'success.main' : 'error.main' }}>
              {change >= 0 ? '+' : ''}{change.toFixed(2)}% today
            </Typography>
          </Typography>
          <Button size="small" onClick={() => choose(coin)} sx={{ minWidth: 0, py: 0 }}>Refresh</Button>
        </Stack>
      )}
    </Stack>
  );
};

/** "Start from a coin": fills price, supply and market cap fields from live data. One picker per slot. */
export const CoinPicker: React.FC<CoinPickerProps> = ({ tool, onFill, onPick }) => {
  const slots = tool.coinSlots ?? ['Start from a coin'];
  return (
    <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gridColumn: slots.length > 1 ? '1 / -1' : undefined }}>
      {slots.map((label, slot) => <SlotPicker key={label} tool={tool} slot={slot} label={label} onFill={onFill} onPick={onPick} />)}
    </Box>
  );
};

interface TrackerFillerProps {
  tool: ToolMeta;
  onFill: (fill: FillSuccess) => void;
}

const BUTTON_LABEL: Record<NonNullable<ToolMeta['tracker']>, string> = {
  lots: 'Import my lots',
  holdings: 'Import my holdings',
  position: 'Import my position',
  'start-value': 'Use my portfolio value',
  'trading-pattern': 'Read my trading pattern',
};

/** "From your tracker": imports real holdings, lots or habits so you do not retype them. */
export const TrackerFiller: React.FC<TrackerFillerProps> = ({ tool, onFill }) => {
  const { coins } = useCrypto();
  const kind = tool.tracker;
  const needsCoin = kind === 'lots' || kind === 'position';
  const held = useMemo(() => heldCoins(loadEntries()), []);
  const [coinId, setCoinId] = useState(held[0]?.coinId ?? '');
  const [outcome, setOutcome] = useState<FillOutcome | null>(null);

  if (!kind) return null;

  const run = () => {
    const entries = loadEntries();
    const result: FillOutcome = kind === 'lots' ? fillLots(entries, coins, coinId)
      : kind === 'position' ? fillPosition(entries, coins, coinId)
        : kind === 'holdings' ? fillHoldings(entries, coins)
          : kind === 'start-value' ? fillStartValue(entries, coins)
            : fillTradingPattern(entries);
    setOutcome(result);
    if (!('error' in result)) onFill(result);
  };

  return (
    <Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'action.hover' }}>
      <Stack spacing={1.25}>
        <Typography variant="subtitle2" fontWeight={600}>From your tracker</Typography>
        {needsCoin && held.length > 0 && (
          <TextField select size="small" label="Coin" value={coinId} onChange={(e) => setCoinId(e.target.value)}>
            {held.map((item) => <MenuItem key={item.coinId} value={item.coinId}>{item.name} ({item.symbol.toUpperCase()})</MenuItem>)}
          </TextField>
        )}
        {needsCoin && held.length === 0
          ? <Typography variant="caption" color="text.secondary">Add a buy in the Tracker and you can import it here.</Typography>
          : <Button size="small" variant="outlined" onClick={run}>{BUTTON_LABEL[kind]}</Button>}
        {outcome && ('error' in outcome
          ? <Alert severity="warning" sx={{ py: 0 }}>{outcome.error}</Alert>
          : <Alert severity="success" sx={{ py: 0 }}>{outcome.message}</Alert>)}
      </Stack>
    </Paper>
  );
};
