import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Box, Button, Paper, Stack, Tab, Table, TableBody, TableCell, TableHead, TableRow, Tabs, TextField, Typography } from '@mui/material';
import { useCrypto, type CryptoCoin } from '../../contexts/CryptoContext';

type MarketTab = 'top' | 'gainers' | 'losers';

const money = (value: number, digits = 2): string =>
  value.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: digits });

const compact = (value: number): string =>
  `$${Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(value)}`;

const percent = (value: number): string => `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;

const toneColor = (value: number): string => (value > 0 ? 'success.main' : value < 0 ? 'error.main' : 'text.primary');

const Markets: React.FC = () => {
  const { coins, loading, error, lastUpdated, refreshData } = useCrypto();
  const [tab, setTab] = useState<MarketTab>('top');
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    const matches = (coin: CryptoCoin) =>
      !term || coin.name.toLowerCase().includes(term) || coin.symbol.toLowerCase().includes(term);
    const filtered = coins.filter(matches);
    if (tab === 'gainers') return filtered.filter((c) => c.price_change_percentage_24h > 0).sort((a, b) => b.price_change_percentage_24h - a.price_change_percentage_24h);
    if (tab === 'losers') return filtered.filter((c) => c.price_change_percentage_24h < 0).sort((a, b) => a.price_change_percentage_24h - b.price_change_percentage_24h);
    return filtered;
  }, [coins, tab, query]);

  return (
    <Stack spacing={3} sx={{ p: { xs: 2, md: 3 } }}>
      <Box>
        <Typography variant="h5" fontWeight={600}>Markets</Typography>
        <Typography variant="body2" color="text.secondary">
          The largest coins by market value, with prices from CoinGecko
          {lastUpdated ? ` (updated ${lastUpdated.toLocaleTimeString()})` : ''}.
        </Typography>
      </Box>

      {error && <Alert severity="warning">Live prices unavailable: {error}. <Button size="small" onClick={() => refreshData()}>Retry</Button></Alert>}

      <Paper variant="outlined">
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} spacing={2} sx={{ p: 2 }}>
          <Tabs value={tab} onChange={(_, value: MarketTab) => setTab(value)}>
            <Tab value="top" label="Top" />
            <Tab value="gainers" label="Gainers" />
            <Tab value="losers" label="Losers" />
          </Tabs>
          <TextField size="small" placeholder="Search name or symbol" value={query} onChange={(e) => setQuery(e.target.value)} sx={{ minWidth: 240 }} />
        </Stack>

        {loading && coins.length === 0 ? (
          <Typography color="text.secondary" sx={{ p: 2 }}>Loading prices…</Typography>
        ) : rows.length === 0 ? (
          <Typography color="text.secondary" sx={{ p: 2 }}>No coins match this view.</Typography>
        ) : (
          <Box sx={{ overflowX: 'auto' }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>#</TableCell>
                  <TableCell>Asset</TableCell>
                  <TableCell align="right">Price</TableCell>
                  <TableCell align="right">24h</TableCell>
                  <TableCell align="right">Market cap</TableCell>
                  <TableCell align="right">Volume</TableCell>
                  <TableCell />
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((coin) => (
                  <TableRow key={coin.id}>
                    <TableCell>{coin.market_cap_rank}</TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <img src={coin.image} alt="" width={20} height={20} loading="lazy" />
                        <span>{coin.name} <Typography component="span" variant="caption" color="text.secondary">{coin.symbol.toUpperCase()}</Typography></span>
                      </Stack>
                    </TableCell>
                    <TableCell align="right">{money(coin.current_price, coin.current_price < 1 ? 6 : 2)}</TableCell>
                    <TableCell align="right" sx={{ color: toneColor(coin.price_change_percentage_24h) }}>{percent(coin.price_change_percentage_24h)}</TableCell>
                    <TableCell align="right">{compact(coin.market_cap)}</TableCell>
                    <TableCell align="right">{compact(coin.total_volume)}</TableCell>
                    <TableCell align="right">
                      <Button size="small" component={Link} to="/tracker">Track</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        )}
      </Paper>
    </Stack>
  );
};

export default Markets;
