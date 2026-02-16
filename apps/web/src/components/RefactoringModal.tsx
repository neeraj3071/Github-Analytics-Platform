import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Chip,
  CircularProgress,
  Alert,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Stack,
  List,
  ListItem,
  ListItemText,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

interface Refactoring {
  id: string;
  type: string;
  description: string;
  category?: string;
  filePath?: string;
  lineStart?: number;
  lineEnd?: number;
}

interface RefactoringModalProps {
  open: boolean;
  onClose: () => void;
  commitSha: string;
  loading: boolean;
  refactorings: Refactoring[];
  error?: string;
}

const getCategoryColor = (category?: string) => {
  switch (category) {
    case 'Extract':
      return 'primary';
    case 'Inline':
      return 'success';
    case 'Move':
      return 'warning';
    case 'Rename':
      return 'info';
    case 'Change':
      return 'error';
    case 'Pull Up':
      return 'secondary';
    case 'Push Down':
      return 'secondary';
    default:
      return 'default';
  }
};

export default function RefactoringModal({
  open,
  onClose,
  commitSha,
  loading,
  refactorings,
  error,
}: RefactoringModalProps) {
  const grouped = refactorings.reduce<Record<string, Refactoring[]>>((acc, ref) => {
    const key = ref.type || 'Unknown';
    if (!acc[key]) acc[key] = [];
    acc[key].push(ref);
    return acc;
  }, {});

  const types = Object.keys(grouped).sort();

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box>
          <Typography variant="h6">Refactorings Detected</Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
            {commitSha}
          </Typography>
        </Box>
      </DialogTitle>

      <DialogContent dividers>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : refactorings.length === 0 ? (
          <Alert severity="info">No refactorings detected for this commit.</Alert>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
              {types.map((type) => (
                <Chip
                  key={type}
                  label={`${type} (${grouped[type].length})`}
                  color={getCategoryColor(grouped[type][0]?.category)}
                  size="small"
                  variant="outlined"
                />
              ))}
            </Stack>

            {types.map((type) => (
              <Accordion key={type} defaultExpanded>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="subtitle2">{type}</Typography>
                    <Chip
                      label={`${grouped[type].length}`}
                      size="small"
                      color={getCategoryColor(grouped[type][0]?.category)}
                      variant="outlined"
                    />
                    {grouped[type][0]?.category && (
                      <Typography variant="caption" color="text.secondary">
                        Category: {grouped[type][0].category}
                      </Typography>
                    )}
                  </Stack>
                </AccordionSummary>
                <AccordionDetails>
                  <List dense>
                    {grouped[type].map((ref) => (
                      <ListItem key={ref.id} alignItems="flex-start" sx={{ px: 0 }}>
                        <ListItemText
                          primary={ref.description || ref.type}
                          secondary={
                            <Stack spacing={0.5}>
                              {ref.filePath && (
                                <Typography
                                  component="span"
                                  variant="caption"
                                  sx={{ color: 'text.secondary', fontFamily: 'monospace' }}
                                >
                                  {ref.filePath}
                                  {ref.lineStart && (
                                    <>
                                      {'  '}•{'  '}
                                      {ref.lineStart}
                                      {ref.lineEnd && ref.lineEnd !== ref.lineStart
                                        ? `-${ref.lineEnd}`
                                        : ''}
                                    </>
                                  )}
                                </Typography>
                              )}
                            </Stack>
                          }
                        />
                      </ListItem>
                    ))}
                  </List>
                </AccordionDetails>
              </Accordion>
            ))}
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
