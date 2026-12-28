import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Autocomplete, Box, Button, IconButton, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { FiPrinter } from 'react-icons/fi';
import { useCrypto, type CryptoCoin } from '../../contexts/CryptoContext';
import { CURRENCIES, formatCurrency, useFxRates, type Currency } from '../../hooks/useFxRates';
import {
  buildHoldings,
  summarize,
  validateDraft,
  valueHoldings,
  type TrackerEntry,
  type TrackerTxType,
} from '../../utils/tracker';
import { loadEntries, saveEntries } from '../../utils/trackerStorage';
import { fetchRemoteEntries, mergeEntries, pushRemoteEntries } from '../../utils/trackerSync';
import { useAuth } from '../../contexts/AuthContext';
import '../../styles/print.css';

const percent = (value: number): string => `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;

const amountText = (value: number): string => value.toLocaleString('en-US', { maximumFractionDigits: 8 });

const newId = (): string => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const toneColor = (value: number): string => (value > 0 ? 'success.main' : value < 0 ? 'error.main' : 'text.primary');

interface FormState {
  coin: CryptoCoin | null;
  type: TrackerTxType;
  amount: string;
  price: string;
}

const emptyForm: FormState = { coin: null, type: 'buy', amount: '', price: '' };

const Tracker: React.FC = () => {
  const { coins, loading, error, lastUpdated, refreshData } = useCrypto();
  const { available, toCurrency } = useFxRates();
  const [currency, setCurrency] = useState<Currency>('usd');
  const [entries, setEntries] = useState<TrackerEntry[]>(loadEntries);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const { user } = useAuth();
  const userId = user?.id ?? null;
  // Syncing starts only after the saved entries are merged in, so an empty local list can't overwrite the cloud copy.
  const [syncedUserId, setSyncedUserId] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Entries and totals are stored in USD. The currency only changes how amounts are shown.
  const money = (usd: number, digits = 2): string => formatCurrency(toCurrency(usd, currency), currency, digits);
  const signedMoney = (usd: number): string => `${usd >= 0 ? '+' : '-'}${money(Math.abs(usd))}`;

  useEffect(() => {
    saveEntries(entries);
  }, [entries]);

  // Signed in: merge the cloud copy into this browser's entries.
  useEffect(() => {
    if (!userId) {
      setSyncedUserId(null);
      return undefined;
    }
    let cancelled = false;
    fetchRemoteEntries(userId)
      .then((remote) => {
        if (cancelled) return;
        setEntries((prev) => mergeEntries(prev, remote));
        setSyncedUserId(userId);
        setSyncError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled) setSyncError(err instanceof Error ? err.message : 'Could not load your synced entries.');
      });
    return () => { cancelled = true; };
  }, [userId]);

  // Signed in and merged: push every change to the account.
  useEffect(() => {
    if (!userId || syncedUserId !== userId) return;
    pushRemoteEntries(userId, entries)
      .then(() => setSyncError(null))
      .catch((err: unknown) => setSyncError(err instanceof Error ? err.message : 'Could not save your entries to your account.'));
  }, [entries, userId, syncedUserId]);

  const quoteFor = (coinId: string) => {
    const coin = coins.find((item) => item.id === coinId);
    return coin ? { price: coin.current_price, change24h: coin.price_change_percentage_24h } : undefined;
  };

  const holdings = useMemo(() => buildHoldings(entries), [entries]);
  const views = useMemo(() => valueHoldings(holdings, quoteFor), [holdings, coins]);
  const summary = useMemo(() => summarize(views, holdings), [views, holdings]);
  const hasUnpricedHoldings = views.some((view) => view.price === null);

  const updateForm = (patch: Partial<FormState>) => {
    setFormError(null);
    setForm((prev) => ({ ...prev, ...patch }));
  };

  const pickCoin = (coin: CryptoCoin | null) => {
    updateForm({ coin, price: coin && !form.price ? String(coin.current_price) : form.price });
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.coin) {
      setFormError('Pick a coin.');
      return;
    }
    const draft = {
      coinId: form.coin.id,
      type: form.type,
      amount: Number(form.amount),
      price: Number(form.price),
    };
    const problem = validateDraft(draft, entries);
    if (problem) {
      setFormError(problem);
      return;
    }
    const entry: TrackerEntry = {
      id: newId(),
      date: new Date().toISOString(),
      coinId: form.coin.id,
      symbol: form.coin.symbol,
      name: form.coin.name,
      image: form.coin.image,
      type: form.type,
      amount: draft.amount,
      price: draft.price,
    };
    setEntries((prev) => [entry, ...prev]);
    setForm((prev) => ({ ...emptyForm, coin: prev.coin }));
  };

  const removeEntry = (id: string) => {
    setEntries((prev) => prev.filter((entry) => entry.id !== id));
  };

  return (
    <Stack spacing={3} sx={{ p: { xs: 2, md: 3 } }}>
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={2} alignItems={{ md: 'center' }}>
        <Box>
          <Typography variant="h5" fontWeight={600}>Portfolio Tracker</Typography>
          <Typography variant="body2" color="text.secondary">
            Record your buys and sells. {userId ? 'Entries sync to your account.' : 'Entries are saved in this browser. Log in to sync them across devices.'} Prices refresh every minute
            {lastUpdated ? ` (updated ${lastUpdated.toLocaleTimeString()})` : ''}.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} className="tracker-noprint">
          <TextField select size="small" label="Currency" sx={{ minWidth: 120 }} value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
            {CURRENCIES.map((code) => (
              <MenuItem key={code} value={code} disabled={code !== 'usd' && !available(code)}>{code.toUpperCase()}</MenuItem>
            ))}
          </TextField>
          <Button variant="outlined" startIcon={<FiPrinter />} onClick={() => window.print()}>Print report</Button>
        </Stack>
      </Stack>

      {error && <Alert severity="warning" className="tracker-noprint">Live prices unavailable: {error}. <Button size="small" onClick={() => refreshData()}>Retry</Button></Alert>}
      {syncError && <Alert severity="error" className="tracker-noprint">Sync problem: {syncError}</Alert>}
      {hasUnpricedHoldings && !error && !loading && (
        <Alert severity="info">Some holdings have no live price yet and are valued at cost.</Alert>
      )}

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        <SummaryCard label="Total value" value={money(summary.totalValue)} />
        <SummaryCard label="Cost basis" value={money(summary.totalCost)} />
        <SummaryCard label="Unrealized P&L" value={signedMoney(summary.unrealizedPnL)} tone={summary.unrealizedPnL} />
        <SummaryCard label="Realized P&L" value={signedMoney(summary.realizedPnL)} tone={summary.realizedPnL} />
        <SummaryCard label="24h change" value={percent(summary.change24h)} tone={summary.change24h} />
      </Stack>

      <Paper variant="outlined" sx={{ p: 2 }} className="tracker-noprint">
        <Typography variant="h6" gutterBottom>Add an entry</Typography>
        <Box component="form" onSubmit={submit}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'flex-start' }}>
            <Autocomplete
              sx={{ minWidth: 260, flex: 2 }}
              options={coins}
              loading={loading}
              value={form.coin}
              onChange={(_, coin) => pickCoin(coin)}
              getOptionLabel={(coin) => `${coin.name} (${coin.symbol.toUpperCase()})`}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              renderInput={(params) => <TextField {...params} label="Coin" />}
            />
            <TextField
              select
              label="Type"
              sx={{ minWidth: 120 }}
              value={form.type}
              onChange={(event) => updateForm({ type: event.target.value as TrackerTxType })}
            >
              <MenuItem value="buy">Buy</MenuItem>
              <MenuItem value="sell">Sell</MenuItem>
            </TextField>
            <TextField
              label="Amount"
              type="number"
              inputProps={{ min: 0, step: 'any' }}
              value={form.amount}
              onChange={(event) => updateForm({ amount: event.target.value })}
            />
            <TextField
              label="Price (USD)"
              type="number"
              inputProps={{ min: 0, step: 'any' }}
              value={form.price}
              onChange={(event) => updateForm({ price: event.target.value })}
            />
            <Button type="submit" variant="contained" sx={{ minHeight: 56, px: 3 }}>Add</Button>
          </Stack>
          {formError && <Alert severity="error" sx={{ mt: 2 }}>{formError}</Alert>}
        </Box>
      </Paper>

      <Paper variant="outlined">
        <Typography variant="h6" sx={{ p: 2 }}>Holdings</Typography>
        {views.length === 0 ? (
          <Typography color="text.secondary" sx={{ px: 2, pb: 2 }}>No holdings yet. Add a buy above to start.</Typography>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Asset</TableCell>
                <TableCell align="right">Amount</TableCell>
                <TableCell align="right">Avg cost</TableCell>
                <TableCell align="right">Price</TableCell>
                <TableCell align="right">Value</TableCell>
                <TableCell align="right">Unrealized P&L</TableCell>
                <TableCell align="right">24h</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {views.map((view) => (
                <TableRow key={view.coinId}>
                  <TableCell>{view.name} <Typography component="span" variant="caption" color="text.secondary">{view.symbol.toUpperCase()}</Typography></TableCell>
                  <TableCell align="right">{amountText(view.amount)}</TableCell>
                  <TableCell align="right">{money(view.avgCost, 6)}</TableCell>
                  <TableCell align="right">{view.price === null ? '—' : money(view.price, 6)}</TableCell>
                  <TableCell align="right">{money(view.value)}</TableCell>
                  <TableCell align="right" sx={{ color: toneColor(view.unrealizedPnL) }}>{signedMoney(view.unrealizedPnL)}</TableCell>
                  <TableCell align="right" sx={{ color: toneColor(view.change24h) }}>{percent(view.change24h)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Paper>

      <Paper variant="outlined">
        <Typography variant="h6" sx={{ p: 2 }}>History</Typography>
        {entries.length === 0 ? (
          <Typography color="text.secondary" sx={{ px: 2, pb: 2 }}>No entries yet.</Typography>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Asset</TableCell>
                <TableCell align="right">Amount</TableCell>
                <TableCell align="right">Price</TableCell>
                <TableCell align="right">Total</TableCell>
                <TableCell className="tracker-noprint" />
              </TableRow>
            </TableHead>
            <TableBody>
              {entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell>{new Date(entry.date).toLocaleString()}</TableCell>
                  <TableCell sx={{ textTransform: 'capitalize' }}>{entry.type}</TableCell>
                  <TableCell>{entry.name} <Typography component="span" variant="caption" color="text.secondary">{entry.symbol.toUpperCase()}</Typography></TableCell>
                  <TableCell align="right">{amountText(entry.amount)}</TableCell>
                  <TableCell align="right">{money(entry.price, 6)}</TableCell>
                  <TableCell align="right">{money(entry.amount * entry.price)}</TableCell>
                  <TableCell align="right" className="tracker-noprint">
                    <IconButton size="small" aria-label="Delete entry" onClick={() => removeEntry(entry.id)}>
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Paper>
    </Stack>
  );
};

const SummaryCard: React.FC<{ label: string; value: string; tone?: number }> = ({ label, value, tone }) => (
  <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
    <Typography variant="caption" color="text.secondary">{label}</Typography>
    <Typography variant="h6" fontWeight={600} sx={{ color: tone === undefined ? 'text.primary' : toneColor(tone) }}>
      {value}
    </Typography>
  </Paper>
);

export default Tracker;
