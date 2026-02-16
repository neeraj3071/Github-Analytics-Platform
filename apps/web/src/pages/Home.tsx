import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@apollo/client';
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Grid,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  CardActions,
} from '@mui/material';
import { SYNC_REPOSITORY, GET_REPOSITORIES } from '../graphql/queries';

export default function Home() {
  const navigate = useNavigate();
  const [owner, setOwner] = useState('');
  const [name, setName] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const { data: reposData, loading: reposLoading } = useQuery(GET_REPOSITORIES);
  const [syncRepo, { loading: syncing, error }] = useMutation(SYNC_REPOSITORY);

  const handleSync = async () => {
    try {
      const variables: any = { owner, name };
      if (fromDate) variables.from = new Date(fromDate).toISOString();
      if (toDate) variables.to = new Date(toDate).toISOString();

      const result = await syncRepo({ variables });

      if (result.data?.syncRepository) {
        alert('Sync started! Job ID: ' + result.data.syncRepository.id);
        navigate(`/repo/${owner}/${name}`);
      }
    } catch (err) {
      console.error('Sync error:', err);
    }
  };

  const handleRepoClick = (repo: any) => {
    navigate(`/repo/${repo.owner}/${repo.name}`);
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        GitHub Repository Analytics
      </Typography>

      <Paper sx={{ p: 3, mb: 4 }}>
        <Typography variant="h6" gutterBottom>
          Sync a Repository
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <TextField
              label="Owner"
              value={owner}
              onChange={e => setOwner(e.target.value)}
              fullWidth
              placeholder="e.g., facebook"
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField
              label="Repository Name"
              value={name}
              onChange={e => setName(e.target.value)}
              fullWidth
              placeholder="e.g., react"
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField
              label="From Date (Optional)"
              type="date"
              value={fromDate}
              onChange={e => setFromDate(e.target.value)}
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField
              label="To Date (Optional)"
              type="date"
              value={toDate}
              onChange={e => setToDate(e.target.value)}
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12}>
            <Button
              variant="contained"
              onClick={handleSync}
              disabled={!owner || !name || syncing}
              fullWidth
              size="large"
            >
              {syncing ? <CircularProgress size={24} /> : 'Sync Repository'}
            </Button>
          </Grid>
        </Grid>
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error.message}
          </Alert>
        )}
      </Paper>

      <Typography variant="h6" gutterBottom>
        Recently Synced Repositories
      </Typography>

      {reposLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Grid container spacing={2}>
          {reposData?.repositories?.map((repo: any) => (
            <Grid item xs={12} md={6} lg={4} key={repo.id}>
              <Card>
                <CardContent>
                  <Typography variant="h6">{repo.fullName}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    {repo.description || 'No description'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    ⭐ {repo.stars} • 🍴 {repo.forks}
                  </Typography>
                  {repo.lastSyncedAt && (
                    <Typography variant="caption" display="block" sx={{ mt: 1 }}>
                      Last synced: {new Date(repo.lastSyncedAt).toLocaleDateString()}
                    </Typography>
                  )}
                </CardContent>
                <CardActions>
                  <Button size="small" onClick={() => handleRepoClick(repo)}>
                    View Analytics
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}
