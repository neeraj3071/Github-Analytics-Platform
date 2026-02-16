import React, { useState } from 'react';
import { useParams, Link as RouterLink } from 'react-router-dom';
import { useQuery } from '@apollo/client';
import {
  Box,
  Paper,
  Typography,
  CircularProgress,
  Alert,
  Button,
  ToggleButton,
  ToggleButtonGroup,
  Breadcrumbs,
  Link,
} from '@mui/material';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { GET_REPOSITORY, GET_LANGUAGE_EVOLUTION } from '../graphql/queries';
import { format } from 'date-fns';

const API_URL = import.meta.env.VITE_API_URL?.replace('/graphql', '') || 'http://localhost:4000';

const COLORS = [
  '#1976d2',
  '#dc004e',
  '#f57c00',
  '#388e3c',
  '#7b1fa2',
  '#c2185b',
  '#0288d1',
  '#5d4037',
];

export default function LanguageEvolution() {
  const { owner, name } = useParams<{ owner: string; name: string }>();
  const [interval, setInterval] = useState<'WEEKLY' | 'MONTHLY'>('MONTHLY');

  const { data: repoData } = useQuery(GET_REPOSITORY, {
    variables: { owner, name },
  });

  const { data, loading, error } = useQuery(GET_LANGUAGE_EVOLUTION, {
    variables: {
      repoId: repoData?.repository?.id,
      interval,
    },
    skip: !repoData?.repository?.id,
  });

  const handleExport = (format: 'csv' | 'xlsx') => {
    const params = new URLSearchParams({
      repoId: repoData?.repository?.id || '',
      format,
      interval,
    });

    window.open(`${API_URL}/export/language-snapshots?${params.toString()}`, '_blank');
  };

  if (!repoData?.repository) {
    return <Alert severity="error">Repository not found</Alert>;
  }

  // Transform data for chart
  const chartData = data?.languageEvolution?.map((snapshot: any) => {
    const point: any = {
      date: format(new Date(snapshot.timestamp), 'MMM yyyy'),
    };
    snapshot.languages.forEach((lang: any) => {
      point[lang.language] = lang.percentage;
    });
    return point;
  });

  // Get all unique languages
  const allLanguages = new Set<string>();
  data?.languageEvolution?.forEach((snapshot: any) => {
    snapshot.languages.forEach((lang: any) => {
      allLanguages.add(lang.language);
    });
  });

  return (
    <Box>
      <Breadcrumbs sx={{ mb: 2 }}>
        <Link component={RouterLink} to="/" underline="hover">
          Home
        </Link>
        <Link component={RouterLink} to={`/repo/${owner}/${name}`} underline="hover">
          {repoData.repository.fullName}
        </Link>
        <Typography color="text.primary">Language Evolution</Typography>
      </Breadcrumbs>

      <Typography variant="h4" gutterBottom>
        Language Evolution
      </Typography>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <ToggleButtonGroup
            value={interval}
            exclusive
            onChange={(_, value) => value && setInterval(value)}
          >
            <ToggleButton value="WEEKLY">Weekly</ToggleButton>
            <ToggleButton value="MONTHLY">Monthly</ToggleButton>
          </ToggleButtonGroup>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button variant="outlined" onClick={() => handleExport('csv')} size="small">
              Export CSV
            </Button>
            <Button variant="outlined" onClick={() => handleExport('xlsx')} size="small">
              Export XLSX
            </Button>
          </Box>
        </Box>
      </Paper>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Alert severity="error">{error.message}</Alert>
      ) : !chartData || chartData.length === 0 ? (
        <Alert severity="info">No language data available yet</Alert>
      ) : (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Language Distribution Over Time (%)
          </Typography>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              {Array.from(allLanguages).map((lang, index) => (
                <Line
                  key={lang}
                  type="monotone"
                  dataKey={lang}
                  stroke={COLORS[index % COLORS.length]}
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </Paper>
      )}
    </Box>
  );
}
