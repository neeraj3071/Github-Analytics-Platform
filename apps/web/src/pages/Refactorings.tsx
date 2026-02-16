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
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Breadcrumbs,
  Link,
  Chip,
} from '@mui/material';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { GET_REPOSITORY, GET_REFACTORINGS } from '../graphql/queries';

const API_URL = import.meta.env.VITE_API_URL?.replace('/graphql', '') || 'http://localhost:4000';

const COLORS = ['#1976d2', '#dc004e', '#f57c00', '#388e3c', '#7b1fa2', '#c2185b'];

export default function Refactorings() {
  const { owner, name } = useParams<{ owner: string; name: string }>();
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [category, setCategory] = useState('');

  const { data: repoData } = useQuery(GET_REPOSITORY, {
    variables: { owner, name },
  });

  const { data, loading, error } = useQuery(GET_REFACTORINGS, {
    variables: {
      repoId: repoData?.repository?.id,
      from: fromDate ? new Date(fromDate).toISOString() : undefined,
      to: toDate ? new Date(toDate).toISOString() : undefined,
      category: category || undefined,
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
    if (category) params.append('category', category);

    window.open(`${API_URL}/export/refactorings?${params.toString()}`, '_blank');
  };

  if (!repoData?.repository) {
    return <Alert severity="error">Repository not found</Alert>;
  }

  // Aggregate by refactoring type
  const typeMap = new Map<string, number>();
  data?.refactorings?.forEach((ref: any) => {
    typeMap.set(ref.refactoringType, (typeMap.get(ref.refactoringType) || 0) + 1);
  });

  const chartData = Array.from(typeMap.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);

  // Source comparison
  const toolDetected = data?.refactorings?.filter((r: any) => r.source === 'TOOL_DETECTED').length || 0;
  const manual = data?.refactorings?.filter((r: any) => r.source === 'MANUAL').length || 0;

  return (
    <Box>
      <Breadcrumbs sx={{ mb: 2 }}>
        <Link component={RouterLink} to="/" underline="hover">
          Home
        </Link>
        <Link component={RouterLink} to={`/repo/${owner}/${name}`} underline="hover">
          {repoData.repository.fullName}
        </Link>
        <Typography color="text.primary">Refactorings</Typography>
      </Breadcrumbs>

      <Typography variant="h4" gutterBottom>
        Refactorings
      </Typography>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Filters
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} md={3}>
            <TextField
              label="From Date"
              type="date"
              value={fromDate}
              onChange={e => setFromDate(e.target.value)}
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField
              label="To Date"
              type="date"
              value={toDate}
              onChange={e => setToDate(e.target.value)}
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <FormControl fullWidth>
              <InputLabel>Category</InputLabel>
              <Select value={category} onChange={e => setCategory(e.target.value)} label="Category">
                <MenuItem value="">All</MenuItem>
                <MenuItem value="GENERAL_SE">General SE</MenuItem>
                <MenuItem value="VR_SPECIFIC">VR Specific</MenuItem>
                <MenuItem value="NOT_REFACTORING">Not Refactoring</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={3}>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button variant="outlined" onClick={() => handleExport('csv')} fullWidth size="small">
                Export CSV
              </Button>
              <Button variant="outlined" onClick={() => handleExport('xlsx')} fullWidth size="small">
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
          <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={12} md={6}>
              <Paper sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom>
                  Source Comparison
                </Typography>
                <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', mt: 2 }}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="h3">{toolDetected}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Tool Detected
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="h3">{manual}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Manual
                    </Typography>
                  </Box>
                </Box>
              </Paper>
            </Grid>
            <Grid item xs={12} md={6}>
              <Paper sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom>
                  Top Refactoring Types
                </Typography>
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={chartData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label
                      >
                        {chartData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    No refactorings found
                  </Typography>
                )}
              </Paper>
            </Grid>
          </Grid>

          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Commit SHA</TableCell>
                  <TableCell>File Path</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell>Source</TableCell>
                  <TableCell>Notes</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data?.refactorings?.map((ref: any) => (
                  <TableRow key={ref.id}>
                    <TableCell>
                      <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                        {ref.commitSha.substring(0, 7)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" noWrap sx={{ maxWidth: 300 }}>
                        {ref.filePath || '-'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{ref.refactoringType}</Typography>
                      {ref.refactoringFamily && (
                        <Typography variant="caption" color="text.secondary">
                          {ref.refactoringFamily}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      {ref.category && (
                        <Chip
                          label={ref.category}
                          size="small"
                          color={
                            ref.category === 'GENERAL_SE'
                              ? 'primary'
                              : ref.category === 'VR_SPECIFIC'
                              ? 'secondary'
                              : 'default'
                          }
                        />
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={ref.source}
                        size="small"
                        color={ref.source === 'TOOL_DETECTED' ? 'info' : 'warning'}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" noWrap sx={{ maxWidth: 200 }}>
                        {ref.notes || '-'}
                      </Typography>
                    </TableCell>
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
