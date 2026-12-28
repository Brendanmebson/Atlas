import React, { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Paper, Stack, TextField, Typography } from '@mui/material';
import { TOOLS } from '../../tools/definitions';
import { useAuth } from '../../contexts/AuthContext';
import { PRO_PRICE_LABEL, finishPendingPayment, getProStatus, loadPendingReference, unlockPro, type ProStatus } from '../../utils/pro';

const isEmail = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());

const Home: React.FC = () => {
  const { user, loading: authLoading, configured, deleteAccount } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState<ProStatus | null>(null);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(loadPendingReference);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const removeAccount = async () => {
    setDeleteError(null);
    setDeleting(true);
    try {
      await deleteAccount();
      navigate('/', { replace: true });
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Could not delete the account. Try again.');
    } finally {
      setDeleting(false);
    }
  };

  const refreshStatus = async () => setStatus(await getProStatus());

  useEffect(() => {
    if (!user) return;
    refreshStatus().catch(() => undefined);
  }, [user]);

  const unlock = async () => {
    setError(null);
    if (!isEmail(email)) {
      setError('Enter the email address for your receipt.');
      return;
    }
    setBusy(true);
    try {
      setStatus(await unlockPro(email.trim()));
      setPending(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment could not be completed.');
      setPending(loadPendingReference());
    } finally {
      setBusy(false);
    }
  };

  const finishPayment = async () => {
    setError(null);
    setBusy(true);
    try {
      const granted = await finishPendingPayment();
      if (granted) {
        setStatus(granted);
        setPending(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not confirm the payment yet.');
    } finally {
      setBusy(false);
    }
  };

  const paidCount = TOOLS.filter((tool) => tool.paid).length;
  const freeCount = TOOLS.length - paidCount;
  const expiry = status?.active ? new Date(status.expiresAt * 1000).toLocaleDateString() : '';

  const proCard = () => {
    if (authLoading) return <Typography color="text.secondary">Checking your account…</Typography>;
    if (!configured) return <Alert severity="info">Accounts are not set up on this site yet, so Pro cannot be unlocked.</Alert>;
    if (!user) {
      return (
        <Stack spacing={2}>
          <Typography variant="h6" fontWeight={600}>Sign in to use Pro</Typography>
          <Typography variant="body2" color="text.secondary">Pro is linked to your account, so you can use it on any device after you pay once.</Typography>
          <Stack direction="row" spacing={2}>
            <Button component={RouterLink} to="/login" variant="contained">Log in</Button>
            <Button component={RouterLink} to="/signup" variant="outlined">Sign up</Button>
          </Stack>
        </Stack>
      );
    }
    if (status?.active) {
      return <Typography>Pro is active on your account until {expiry}.</Typography>;
    }
    return (
      <Stack spacing={2}>
        <Typography variant="h6" fontWeight={600}>Unlock Pro</Typography>
        <Typography variant="body2" color="text.secondary">
          Unlock all {paidCount} Pro tools for {PRO_PRICE_LABEL}, valid for one year on your account. Payment is handled by Paystack.
        </Typography>
        {pending && (
          <Alert severity="info" action={<Button size="small" onClick={finishPayment} disabled={busy}>Finish</Button>}>
            A payment was started but not confirmed. If you paid, press Finish.
          </Alert>
        )}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'flex-start' }}>
          <TextField label="Email for receipt" type="email" value={email} onChange={(e) => setEmail(e.target.value)} sx={{ minWidth: 280 }} />
          <Button variant="contained" onClick={unlock} disabled={busy} sx={{ minHeight: 56, px: 3 }}>
            {busy ? 'Working…' : 'Unlock Pro'}
          </Button>
        </Stack>
        {error && <Alert severity="error">{error}</Alert>}
      </Stack>
    );
  };

  return (
    <Stack spacing={3} sx={{ p: { xs: 2, md: 3 }, maxWidth: 900 }}>
      <Box>
        <Typography variant="h5" fontWeight={600}>Home</Typography>
        <Typography variant="body2" color="text.secondary">
          {TOOLS.length} crypto tools are in the sidebar: {freeCount} free and {paidCount} Pro. Free tools run in your browser. Pro tools run on our server. Results are estimates, not financial or tax advice.
        </Typography>
      </Box>

      <Paper variant="outlined" sx={{ p: 2 }}>{proCard()}</Paper>

      <Paper variant="outlined" sx={{ p: 2 }}>
        <Typography variant="h6" fontWeight={600} gutterBottom>Start here</Typography>
        <Stack spacing={1}>
          <Typography variant="body2"><RouterLink to="/tracker">Portfolio tracker</RouterLink>: log buys and sells and see your gains. Sign in to sync it across devices.</Typography>
          <Typography variant="body2"><RouterLink to="/markets">Markets</RouterLink>: the largest coins with live prices.</Typography>
          <Typography variant="body2"><RouterLink to="/help">Help</RouterLink>: answers about the tracker, your data and prices.</Typography>
        </Stack>
      </Paper>

      {user && (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="h6" fontWeight={600} gutterBottom>Delete account</Typography>
          <Typography variant="body2" color="text.secondary">
            This permanently deletes your account, the entries synced to it and your Pro access. Entries saved only in this browser stay on this device until you clear them. It cannot be undone.
          </Typography>
          <Button color="error" variant="outlined" onClick={() => setConfirmDelete(true)} sx={{ mt: 2 }}>
            Delete account
          </Button>
        </Paper>
      )}

      <Dialog open={confirmDelete} onClose={() => !deleting && setConfirmDelete(false)}>
        <DialogTitle>Delete your account?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Your account, synced entries and Pro access will be removed. You will be signed out. Payments made through Paystack are not refunded by deleting your account.
          </DialogContentText>
          {deleteError && <Alert severity="error" sx={{ mt: 2 }}>{deleteError}</Alert>}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDelete(false)} disabled={deleting}>Cancel</Button>
          <Button color="error" variant="contained" onClick={removeAccount} disabled={deleting}>
            {deleting ? 'Deleting…' : 'Delete account'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
};

export default Home;
