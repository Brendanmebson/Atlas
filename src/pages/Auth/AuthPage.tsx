import React, { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { Alert, Button, Stack, TextField, Typography } from '@mui/material';
import InfoLayout from '../Info/InfoLayout';
import { useAuth } from '../../contexts/AuthContext';

type Mode = 'login' | 'signup';

const isEmail = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());

const messageOf = (err: unknown): string => (err instanceof Error ? err.message : 'Something went wrong. Try again.');

const AuthPage: React.FC<{ mode: Mode }> = ({ mode }) => {
  const navigate = useNavigate();
  const { user, configured, signIn, signUp, signOut } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const isSignup = mode === 'signup';

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (!isEmail(email)) return setError('Enter a valid email address.');
    if (password.length < 8) return setError('Use a password of at least 8 characters.');
    if (isSignup && password !== confirm) return setError('The passwords do not match.');

    setBusy(true);
    try {
      if (isSignup) {
        const { needsConfirmation } = await signUp(email.trim(), password);
        if (needsConfirmation) setNotice('Check your email and click the confirmation link to finish signing up.');
        else navigate('/home');
      } else {
        await signIn(email.trim(), password);
        navigate('/home');
      }
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  const title = isSignup ? 'Create your account' : 'Log in to Meridianfi';

  return (
    <InfoLayout
      title={title}
      crumb={isSignup ? 'Sign up' : 'Log in'}
      heading={title}
      lead={isSignup
        ? 'Sign up to sync your tracker across devices and to use Pro tools on any device. The tracker and free tools work without an account.'
        : 'Log in to sync your tracker and use Pro tools.'}
    >
      <section className="lp-section" style={{ paddingTop: 20 }}>
        <div className="lp-container" style={{ maxWidth: 480 }}>
          {!configured && <Alert severity="info">Accounts are not set up on this site yet.</Alert>}

          {user ? (
            <Stack spacing={2}>
              <Typography>You are signed in as {user.email}.</Typography>
              <Stack direction="row" spacing={2}>
                <Button variant="contained" onClick={() => navigate('/home')}>Go to Home</Button>
                <Button variant="outlined" onClick={() => signOut()}>Sign out</Button>
              </Stack>
            </Stack>
          ) : (
            <Stack component="form" spacing={2} onSubmit={submit} noValidate>
              <TextField label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={!configured || busy} />
              <TextField label="Password" type="password" autoComplete={isSignup ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} disabled={!configured || busy} helperText={isSignup ? 'At least 8 characters.' : undefined} />
              {isSignup && (
                <TextField label="Confirm password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} disabled={!configured || busy} />
              )}
              {error && <Alert severity="error">{error}</Alert>}
              {notice && <Alert severity="success">{notice}</Alert>}
              <Button type="submit" variant="contained" disabled={!configured || busy} sx={{ minHeight: 48 }}>
                {busy ? 'Please wait…' : isSignup ? 'Sign up' : 'Log in'}
              </Button>
              <Typography variant="body2" color="text.secondary">
                {isSignup
                  ? <>Already have an account? <RouterLink to="/login">Log in</RouterLink></>
                  : <>New to Meridianfi? <RouterLink to="/signup">Sign up</RouterLink></>}
              </Typography>
            </Stack>
          )}
        </div>
      </section>
    </InfoLayout>
  );
};

export default AuthPage;
