import React from 'react';
import { useParams, Link as RouterLink } from 'react-router-dom';
import { useQuery } from '@apollo/client';
import {
  Box,
  Paper,
  Typography,
  Grid,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  Button,
  Breadcrumbs,
  Link,
} from '@mui/material';
import { GET_REPOSITORY, GET_REPO_SUMMARY } from '../graphql/queries';

export default function RepoOverview() {
  const { owner, name } = useParams<{ owner: string; name: string }>();

  const { data: repoData, loading: repoLoading, error: repoError } = useQuery(GET_REPOSITORY, {
    variables: { owner, name },
  });

  const { data: summaryData, loading: summaryLoading } = useQuery(GET_REPO_SUMMARY, {
    variables: { repoId: repoData?.repository?.id },
    skip: !repoData?.repository?.id,
  });

  if (repoLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (repoError || !repoData?.repository) {
    return <Alert severity="error">Repository not found or not synced yet</Alert>;
  }

  const repo = repoData.repository;
  const summary = summaryData?.repoSummary;

  return (
    <Box>
      <Breadcrumbs sx={{ mb: 2 }}>
        <Link component={RouterLink} to="/" underline="hover">
          Home
        </Link>
        <Typography color="text.primary">{repo.fullName}</Typography>
      </Breadcrumbs>

      <Typography variant="h4" gutterBottom>
        {repo.fullName}
      </Typography>
      {repo.description && (
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          {repo.description}
        </Typography>
      )}

      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h4">{repo.stars}</Typography>
              <Typography variant="body2" color="text.secondary">
                Stars
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h4">{repo.forks}</Typography>
              <Typography variant="body2" color="text.secondary">
                Forks
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h4">{summary?.totalCommits || 0}</Typography>
              <Typography variant="body2" color="text.secondary">
                Commits
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h4">{summary?.totalChanges || 0}</Typography>
              <Typography variant="body2" color="text.secondary">
                Total Changes
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {summaryLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              Top Contributors
            </Typography>
            {summary?.topContributors?.slice(0, 5).map((contributor: any) => (
              <Box key={contributor.user.login} sx={{ mb: 2 }}>
                <Typography variant="body1">
                  {contributor.user.name || contributor.user.login}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {contributor.totalCommits} commits • +{contributor.totalAdditions} / -
                  {contributor.totalDeletions}
                </Typography>
              </Box>
            ))}
          </Paper>

          {summary?.topRefactoringTypes && summary.topRefactoringTypes.length > 0 && (
            <Paper sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" gutterBottom>
                Top Refactoring Types
              </Typography>
              {summary.topRefactoringTypes.slice(0, 5).map((refType: any) => (
                <Box key={refType.type} sx={{ mb: 1 }}>
                  <Typography variant="body1">
                    {refType.type}: {refType.count}
                  </Typography>
                </Box>
              ))}
            </Paper>
          )}
        </>
      )}

      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} md={3}>
          <Button
            component={RouterLink}
            to={`/repo/${owner}/${name}/commits`}
            variant="outlined"
            fullWidth
          >
            View Commits
          </Button>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Button
            component={RouterLink}
            to={`/repo/${owner}/${name}/contributors`}
            variant="outlined"
            fullWidth
          >
            View Contributors
          </Button>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Button
            component={RouterLink}
            to={`/repo/${owner}/${name}/languages`}
            variant="outlined"
            fullWidth
          >
            Language Evolution
          </Button>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Button
            component={RouterLink}
            to={`/repo/${owner}/${name}/refactorings`}
            variant="outlined"
            fullWidth
          >
            View Refactorings
          </Button>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Button
            component={RouterLink}
            to={`/repo/${owner}/${name}/analytics`}
            variant="contained"
            fullWidth
            color="primary"
          >
            Analytics Dashboard
          </Button>
        </Grid>
      </Grid>
    </Box>
  );
}
