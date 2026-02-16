import { useState } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Tabs,
  Tab,
  Card,
  CardContent,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  CircularProgress,
  Alert,
  LinearProgress,
} from '@mui/material';
import { useQuery, gql } from '@apollo/client';
import { useParams } from 'react-router-dom';
import {
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  BugReport as BugIcon,
  CheckCircle as CheckIcon,
  Warning as WarningIcon,
} from '@mui/icons-material';

const GET_CHURN_HOTSPOTS = gql`
  query GetChurnHotspots($repoId: ID!, $limit: Int) {
    churnHotspots(repoId: $repoId, limit: $limit) {
      filePath
      totalChanges
      totalAdditions
      totalDeletions
      uniqueAuthors
      changeFrequency
      riskScore
    }
  }
`;

const GET_QUALITY_METRICS = gql`
  query GetQualityMetrics($repoId: ID!) {
    qualityMetrics(repoId: $repoId) {
      coverageTrend {
        current {
          lineCoverage
          timestamp
        }
        previous {
          lineCoverage
          timestamp
        }
        delta
        trend
      }
      flakyTests {
        name
        className
        flakyCount
      }
      recentTestRuns {
        id
        runAt
        status
        totalTests
        passedTests
        failedTests
      }
      testPassRate
      averageTestDuration
    }
  }
`;

const GET_DEPLOYMENT_METRICS = gql`
  query GetDeploymentMetrics($repoId: ID!) {
    deploymentMetrics(repoId: $repoId) {
      deploymentFrequency
      changeFailureRate
      averageLeadTime
      totalReleases
      successfulDeployments
      failedDeployments
    }
  }
`;

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`analytics-tabpanel-${index}`}
      aria-labelledby={`analytics-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

export default function Analytics() {
  const { owner, name } = useParams<{ owner: string; name: string }>();
  const [tabValue, setTabValue] = useState(0);

  // Get repository ID first
  const { data: repoData } = useQuery(
    gql`
      query GetRepository($owner: String!, $name: String!) {
        repository(owner: $owner, name: $name) {
          id
        }
      }
    `,
    { variables: { owner, name } }
  );

  const repoId = repoData?.repository?.id;

  const {
    data: churnData,
    loading: churnLoading,
    error: churnError,
  } = useQuery(GET_CHURN_HOTSPOTS, {
    variables: { repoId, limit: 20 },
    skip: !repoId,
  });

  const {
    data: qualityData,
    loading: qualityLoading,
    error: qualityError,
  } = useQuery(GET_QUALITY_METRICS, {
    variables: { repoId },
    skip: !repoId,
  });

  const {
    data: deploymentData,
    loading: deploymentLoading,
    error: deploymentError,
  } = useQuery(GET_DEPLOYMENT_METRICS, {
    variables: { repoId },
    skip: !repoId,
  });

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const getRiskColor = (riskScore: number) => {
    if (riskScore >= 70) return 'error';
    if (riskScore >= 40) return 'warning';
    return 'success';
  };

  return (
    <Container maxWidth="xl">
      <Box sx={{ my: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Analytics Dashboard
        </Typography>
        <Typography variant="body1" color="text.secondary" gutterBottom>
          Comprehensive insights into code quality, churn patterns, and deployment metrics
        </Typography>

        <Paper sx={{ mt: 3 }}>
          <Tabs
            value={tabValue}
            onChange={handleTabChange}
            aria-label="analytics tabs"
            variant="fullWidth"
          >
            <Tab label="Code Churn Hotspots" />
            <Tab label="Quality Metrics" />
            <Tab label="Deployment Analytics" />
          </Tabs>

          {/* Code Churn Tab */}
          <TabPanel value={tabValue} index={0}>
            {churnLoading && (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                <CircularProgress />
              </Box>
            )}

            {churnError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                Error loading churn data: {churnError.message}
              </Alert>
            )}

            {churnData?.churnHotspots && (
              <>
                <Typography variant="h6" gutterBottom>
                  High-Risk Files
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Files with frequent changes that may require attention
                </Typography>

                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>File Path</TableCell>
                        <TableCell align="right">Changes</TableCell>
                        <TableCell align="right">+/-</TableCell>
                        <TableCell align="right">Authors</TableCell>
                        <TableCell align="right">Change Frequency</TableCell>
                        <TableCell align="right">Risk Score</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {churnData.churnHotspots.map((hotspot: any, index: number) => (
                        <TableRow key={index}>
                          <TableCell>
                            <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                              {hotspot.filePath}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">{hotspot.totalChanges}</TableCell>
                          <TableCell align="right">
                            <Typography variant="body2" color="text.secondary">
                              +{hotspot.totalAdditions} / -{hotspot.totalDeletions}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">{hotspot.uniqueAuthors}</TableCell>
                          <TableCell align="right">
                            {hotspot.changeFrequency.toFixed(2)}/day
                          </TableCell>
                          <TableCell align="right">
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <LinearProgress
                                variant="determinate"
                                value={Math.min(100, hotspot.riskScore)}
                                color={getRiskColor(hotspot.riskScore)}
                                sx={{ width: 60, height: 8, borderRadius: 1 }}
                              />
                              <Chip
                                label={hotspot.riskScore.toFixed(0)}
                                color={getRiskColor(hotspot.riskScore)}
                                size="small"
                              />
                            </Box>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </>
            )}
          </TabPanel>

          {/* Quality Metrics Tab */}
          <TabPanel value={tabValue} index={1}>
            {qualityLoading && (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                <CircularProgress />
              </Box>
            )}

            {qualityError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                Error loading quality data: {qualityError.message}
              </Alert>
            )}

            {qualityData?.qualityMetrics && (
              <Grid container spacing={3}>
                {/* Coverage Trend */}
                <Grid item xs={12} md={6}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        Code Coverage Trend
                      </Typography>
                      {qualityData.qualityMetrics.coverageTrend ? (
                        <Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                            <Typography variant="h3">
                              {qualityData.qualityMetrics.coverageTrend.current?.lineCoverage?.toFixed(1)}%
                            </Typography>
                            {qualityData.qualityMetrics.coverageTrend.trend === 'up' && (
                              <TrendingUpIcon color="success" fontSize="large" />
                            )}
                            {qualityData.qualityMetrics.coverageTrend.trend === 'down' && (
                              <TrendingDownIcon color="error" fontSize="large" />
                            )}
                          </Box>
                          <Typography variant="body2" color="text.secondary">
                            {qualityData.qualityMetrics.coverageTrend.delta > 0 ? '+' : ''}
                            {qualityData.qualityMetrics.coverageTrend.delta.toFixed(1)}% from previous
                          </Typography>
                        </Box>
                      ) : (
                        <Typography color="text.secondary">No coverage data available</Typography>
                      )}
                    </CardContent>
                  </Card>
                </Grid>

                {/* Test Pass Rate */}
                <Grid item xs={12} md={6}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        Test Pass Rate
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                        <Typography variant="h3">
                          {qualityData.qualityMetrics.testPassRate?.toFixed(1)}%
                        </Typography>
                        <CheckIcon
                          color={qualityData.qualityMetrics.testPassRate >= 95 ? 'success' : 'warning'}
                          fontSize="large"
                        />
                      </Box>
                      {qualityData.qualityMetrics.averageTestDuration && (
                        <Typography variant="body2" color="text.secondary">
                          Avg duration: {(qualityData.qualityMetrics.averageTestDuration / 1000).toFixed(2)}s
                        </Typography>
                      )}
                    </CardContent>
                  </Card>
                </Grid>

                {/* Flaky Tests */}
                <Grid item xs={12}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <BugIcon />
                          Flaky Tests
                        </Box>
                      </Typography>
                      {qualityData.qualityMetrics.flakyTests?.length > 0 ? (
                        <TableContainer>
                          <Table size="small">
                            <TableHead>
                              <TableRow>
                                <TableCell>Test Name</TableCell>
                                <TableCell>Class</TableCell>
                                <TableCell align="right">Flaky Count</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {qualityData.qualityMetrics.flakyTests.map((test: any, index: number) => (
                                <TableRow key={index}>
                                  <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                                    {test.name}
                                  </TableCell>
                                  <TableCell>{test.className || '-'}</TableCell>
                                  <TableCell align="right">
                                    <Chip label={test.flakyCount} color="warning" size="small" />
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </TableContainer>
                      ) : (
                        <Alert severity="success">No flaky tests detected!</Alert>
                      )}
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
            )}
          </TabPanel>

          {/* Deployment Metrics Tab */}
          <TabPanel value={tabValue} index={2}>
            {deploymentLoading && (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                <CircularProgress />
              </Box>
            )}

            {deploymentError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                Error loading deployment data: {deploymentError.message}
              </Alert>
            )}

            {deploymentData?.deploymentMetrics && (
              <Grid container spacing={3}>
                {/* Deployment Frequency */}
                <Grid item xs={12} md={4}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom color="primary">
                        Deployment Frequency
                      </Typography>
                      <Typography variant="h3">
                        {deploymentData.deploymentMetrics.deploymentFrequency.toFixed(2)}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        deployments per day
                      </Typography>
                      <Box sx={{ mt: 2 }}>
                        <Typography variant="caption" color="text.secondary">
                          Total: {deploymentData.deploymentMetrics.totalReleases} deployments
                        </Typography>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>

                {/* Change Failure Rate */}
                <Grid item xs={12} md={4}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        Change Failure Rate
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="h3">
                          {deploymentData.deploymentMetrics.changeFailureRate.toFixed(1)}%
                        </Typography>
                        {deploymentData.deploymentMetrics.changeFailureRate < 15 ? (
                          <CheckIcon color="success" fontSize="large" />
                        ) : (
                          <WarningIcon color="warning" fontSize="large" />
                        )}
                      </Box>
                      <Box sx={{ mt: 2, display: 'flex', gap: 2 }}>
                        <Typography variant="caption" color="success.main">
                          ✓ {deploymentData.deploymentMetrics.successfulDeployments} successful
                        </Typography>
                        <Typography variant="caption" color="error.main">
                          ✗ {deploymentData.deploymentMetrics.failedDeployments} failed
                        </Typography>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>

                {/* Average Lead Time */}
                <Grid item xs={12} md={4}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        Average Lead Time
                      </Typography>
                      {deploymentData.deploymentMetrics.averageLeadTime ? (
                        <>
                          <Typography variant="h3">
                            {(deploymentData.deploymentMetrics.averageLeadTime / 24).toFixed(1)}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            days from commit to deploy
                          </Typography>
                        </>
                      ) : (
                        <Typography color="text.secondary">No data available</Typography>
                      )}
                    </CardContent>
                  </Card>
                </Grid>

                {/* DORA Metrics Info */}
                <Grid item xs={12}>
                  <Alert severity="info">
                    <Typography variant="subtitle2" gutterBottom>
                      DORA Metrics (DevOps Research and Assessment)
                    </Typography>
                    <Typography variant="body2">
                      These metrics help measure software delivery performance and operational efficiency.
                      Elite performers typically have: Deployment Frequency (multiple times per day),
                      Change Failure Rate (&lt; 15%), and Lead Time (&lt; 1 day).
                    </Typography>
                  </Alert>
                </Grid>
              </Grid>
            )}
          </TabPanel>
        </Paper>
      </Box>
    </Container>
  );
}
