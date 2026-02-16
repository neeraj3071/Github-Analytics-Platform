import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { ApolloProvider } from '@apollo/client';
import { ThemeProvider, createTheme, CssBaseline } from '@mui/material';
import { AppBar, Toolbar, Typography, Container, Box } from '@mui/material';
import { apolloClient } from './lib/apollo';
import Home from './pages/Home.tsx';
import RepoOverview from './pages/RepoOverview.tsx';
import Commits from './pages/Commits.tsx';
import Contributors from './pages/Contributors.tsx';
import LanguageEvolution from './pages/LanguageEvolution.tsx';
import Refactorings from './pages/Refactorings.tsx';
import Analytics from './pages/Analytics.tsx';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
});

function App() {
  return (
    <ApolloProvider client={apolloClient}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Router>
          <Box sx={{ flexGrow: 1 }}>
            <AppBar position="static">
              <Toolbar>
                <Typography
                  variant="h6"
                  component={Link}
                  to="/"
                  sx={{ flexGrow: 1, textDecoration: 'none', color: 'inherit' }}
                >
                  GitHub Analytics Platform
                </Typography>
              </Toolbar>
            </AppBar>
            <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/repo/:owner/:name" element={<RepoOverview />} />
                <Route path="/repo/:owner/:name/commits" element={<Commits />} />
                <Route path="/repo/:owner/:name/contributors" element={<Contributors />} />
                <Route path="/repo/:owner/:name/languages" element={<LanguageEvolution />} />
                <Route path="/repo/:owner/:name/refactorings" element={<Refactorings />} />
                <Route path="/repo/:owner/:name/analytics" element={<Analytics />} />
              </Routes>
            </Container>
          </Box>
        </Router>
      </ThemeProvider>
    </ApolloProvider>
  );
}

export default App;
