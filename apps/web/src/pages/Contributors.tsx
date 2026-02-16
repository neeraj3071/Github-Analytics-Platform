import React, { useState } from 'react';
import { useParams, Link as RouterLink } from 'react-router-dom';
import { useQuery } from '@apollo/client';
import {
  Box,
  Paper,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  Alert,
  Button,
  TextField,
  Grid,
  Breadcrumbs,
  Link,
} from '@mui/material';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { GET_REPOSITORY, GET_CONTRIBUTORS } from '../graphql/queries';

const API_URL = import.meta.env.VITE_API_URL?.replace('/graphql', '') || 'http://localhost:4000';

export default function Contributors() {
  const { owner, name } = useParams<{ owner: string; name: string }>();
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const { data: repoData } = useQuery(GET_REPOSITORY, {
    variables: { owner, name },
  });

  const { data, loading, error } = useQuery(GET_CONTRIBUTORS, {
    variables: {
      repoId: repoData?.repository?.id,
      from: fromDate ? new Date(fromDate).toISOString() : undefined,
      to: toDate ? new Date(toDate).toISOString() : undefined,
    },
    skip: !repoData?.repository?.id,
  });

  const handleExport = (format: 'csv' | 'xlsx') => {
    const params = new URLSearchParams({
      repoId: repoData?.repository?.id || '',
      format,
    });
    if (fromDate) params.append('from', new Date(fromDate).toISOString());
    if (toDate) params.append('to', new Date(toDate).toISOString());

    window.open(`${API_URL}/export/contributors?${params.toString()}`, '_blank');
  };

  if (!repoData?.repository) {
    return <Alert severity="error">Repository not found</Alert>;
  }

  const chartData = data?.contributors?.slice(0, 10).map((c: any) => ({
    name: c.user.name || c.user.login,
    commits: c.totalCommits,
    additions: c.totalAdditions,
    deletions: c.totalDeletions,
  }));

  return (
    <Box>
      <Breadcrumbs sx={{ mb: 2 }}>
        <Link component={RouterLink} to="/" underline="hover">
          Home
        </Link>
        <Link component={RouterLink} to={`/repo/${owner}/${name}`} underline="hover">
          {repoData.repository.fullName}
        </Link>
        <Typography color="text.primary">Contributors</Typography>
      </Breadcrumbs>

      <Typography variant="h4" gutterBottom>
        Contributors
      </Typography>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Filters
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <TextField
              label="From Date"
              type="date"
              value={fromDate}
              onChange={e => setFromDate(e.target.value)}
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <TextField
              label="To Date"
              type="date"
              value={toDate}
              onChange={e => setToDate(e.target.value)}
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button variant="outlined" onClick={() => handleExport('csv')} fullWidth>
                Export CSV
              </Button>
              <Button variant="outlined" onClick={() => handleExport('xlsx')} fullWidth>
                Export XLSX
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Alert severity="error">{error.message}</Alert>
      ) : (
        <>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              Top Contributors by Commits
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="commits" fill="#1976d2" name="Commits" />
              </BarChart>
            </ResponsiveContainer>
          </Paper>

          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Contributor</TableCell>
                  <TableCell align="right">Commits</TableCell>
                  <TableCell align="right">Additions</TableCell>
                  <TableCell align="right">Deletions</TableCell>
                  <TableCell align="right">Total Changes</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data?.contributors?.map((contributor: any) => (
                  <TableRow key={contributor.user.id}>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {contributor.user.avatarUrl && (
                          <img
                            src={contributor.user.avatarUrl}
                            alt={contributor.user.login}
                            style={{ width: 32, height: 32, borderRadius: '50%' }}
                          />
                        )}
                        <Box>
                          <Typography variant="body2">
                            {contributor.user.name || contributor.user.login}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            @{contributor.user.login}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell align="right">{contributor.totalCommits}</TableCell>
                    <TableCell align="right" sx={{ color: 'success.main' }}>
                      +{contributor.totalAdditions}
                    </TableCell>
                    <TableCell align="right" sx={{ color: 'error.main' }}>
                      -{contributor.totalDeletions}
                    </TableCell>
                    <TableCell align="right">{contributor.totalChanges}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </>
      )}
    </Box>
  );
}
