import React, { useState } from 'react';
import { useParams, Link as RouterLink } from 'react-router-dom';
import { useQuery, useMutation } from '@apollo/client';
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
import { GET_REPOSITORY, GET_COMMITS, DETECT_REFACTORINGS } from '../graphql/queries';
import RefactoringModal from '../components/RefactoringModal';
import { format } from 'date-fns';

const API_URL = import.meta.env.VITE_API_URL?.replace('/graphql', '') || 'http://localhost:4000';

export default function Commits() {
  const { owner, name } = useParams<{ owner: string; name: string }>();
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [authorFilter, setAuthorFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCommitSha, setSelectedCommitSha] = useState('');
  const [refactoringResults, setRefactoringResults] = useState<any[]>([]);

  const { data: repoData } = useQuery(GET_REPOSITORY, {
    variables: { owner, name },
  });

  const [detectRefactorings, { loading: refactoringLoading, error: refactoringError }] = useMutation(
    DETECT_REFACTORINGS,
    {
      onCompleted: (data) => {
        setRefactoringResults(data?.detectRefactoringsForCommit?.refactorings || []);
      },
    }
  );

  const handleDetectRefactorings = async (commitSha: string) => {
    setSelectedCommitSha(commitSha);
    setModalOpen(true);
    await detectRefactorings({
      variables: {
        repositoryId: repoData?.repository?.id,
        commitSha,
      },
    });
  };

  const { data, loading, error, fetchMore } = useQuery(GET_COMMITS, {
    variables: {
      repoId: repoData?.repository?.id,
      from: fromDate ? new Date(fromDate).toISOString() : undefined,
      to: toDate ? new Date(toDate).toISOString() : undefined,
      author: authorFilter || undefined,
      limit: 50,
    },
    skip: !repoData?.repository?.id,
  });

  const handleLoadMore = () => {
    if (data?.commits?.pageInfo?.hasNextPage) {
      fetchMore({
        variables: {
          after: data.commits.pageInfo.endCursor,
        },
      });
    }
  };

  const handleExport = (format: 'csv' | 'xlsx') => {
    const params = new URLSearchParams({
      repoId: repoData?.repository?.id || '',
      format,
    });
    if (fromDate) params.append('from', new Date(fromDate).toISOString());
    if (toDate) params.append('to', new Date(toDate).toISOString());
    if (authorFilter) params.append('author', authorFilter);

    window.open(`${API_URL}/export/commits?${params.toString()}`, '_blank');
  };

  if (!repoData?.repository) {
    return <Alert severity="error">Repository not found</Alert>;
  }

  return (
    <Box>
      <Breadcrumbs sx={{ mb: 2 }}>
        <Link component={RouterLink} to="/" underline="hover">
          Home
        </Link>
        <Link component={RouterLink} to={`/repo/${owner}/${name}`} underline="hover">
          {repoData.repository.fullName}
        </Link>
        <Typography color="text.primary">Commits</Typography>
      </Breadcrumbs>

      <Typography variant="h4" gutterBottom>
        Commits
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
            <TextField
              label="Author"
              value={authorFilter}
              onChange={e => setAuthorFilter(e.target.value)}
              fullWidth
              placeholder="username"
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button variant="outlined" onClick={() => handleExport('csv')} size="small">
                Export CSV
              </Button>
              <Button variant="outlined" onClick={() => handleExport('xlsx')} size="small">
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
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Total: {data?.commits?.totalCount || 0} commits
          </Typography>

          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>SHA</TableCell>
                  <TableCell>Author</TableCell>
                  <TableCell>Message</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell align="right">+/-</TableCell>
                  <TableCell align="right">Files</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data?.commits?.edges?.map(({ node: commit }: any) => (
                  <TableRow key={commit.id}>
                    <TableCell>
                      <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                        {commit.sha.substring(0, 7)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {commit.author.avatarUrl && (
                          <img
                            src={commit.author.avatarUrl}
                            alt={commit.author.login}
                            style={{ width: 24, height: 24, borderRadius: '50%' }}
                          />
                        )}
                        <Typography variant="body2">
                          {commit.author.name || commit.author.login}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" noWrap sx={{ maxWidth: 400 }}>
                        {commit.message.split('\n')[0]}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {format(new Date(commit.committedAt), 'MMM dd, yyyy')}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" sx={{ color: 'success.main' }}>
                        +{commit.additions}
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'error.main' }}>
                        -{commit.deletions}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">{commit.changedFiles}</TableCell>
                    <TableCell align="right">
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => handleDetectRefactorings(commit.sha)}
                      >
                        Refactorings
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          {data?.commits?.pageInfo?.hasNextPage && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
              <Button variant="outlined" onClick={handleLoadMore}>
                Load More
              </Button>
            </Box>
          )}
        </>
      )}

      <RefactoringModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        commitSha={selectedCommitSha}
        loading={refactoringLoading}
        refactorings={refactoringResults}
        error={refactoringError?.message}
      />
    </Box>
  );
}
