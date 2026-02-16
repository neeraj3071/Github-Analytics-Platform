import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import depthLimit from 'graphql-depth-limit';
import { typeDefs } from './graphql/schema';
import { resolvers } from './graphql/resolvers';
import { createLoaders } from './graphql/loaders';
import { logger } from './utils/logger';
import { exportService } from './services/export.service';

const app = express();
const PORT = process.env.PORT || 4000;

async function startServer() {
  // Create Apollo Server
  const server = new ApolloServer({
    typeDefs,
    resolvers,
    introspection: process.env.GRAPHQL_INTROSPECTION === 'true',
    validationRules: [
      depthLimit(parseInt(process.env.GRAPHQL_MAX_DEPTH || '10')),
    ],
    formatError: error => {
      logger.error({ error }, 'GraphQL error');
      return error;
    },
  });

  await server.start();

  // Middleware
  app.use(cors());
  app.use(express.json());

  // Health check
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Export endpoints
  app.get('/export/commits', async (req, res) => {
    try {
      const { repoId, format = 'csv', from, to, author } = req.query;

      if (!repoId) {
        return res.status(400).json({ error: 'repoId is required' });
      }

      const filters: any = {};
      if (from) filters.from = new Date(from as string);
      if (to) filters.to = new Date(to as string);
      if (author) filters.author = author as string;

      const buffer = await exportService.exportCommits(
        repoId as string,
        format as 'csv' | 'xlsx',
        filters
      );

      const filename = `commits-${Date.now()}.${format}`;
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader(
        'Content-Type',
        format === 'csv' ? 'text/csv' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.send(buffer);
    } catch (error: any) {
      logger.error({ error }, 'Export commits failed');
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/export/contributors', async (req, res) => {
    try {
      const { repoId, format = 'csv', from, to } = req.query;

      if (!repoId) {
        return res.status(400).json({ error: 'repoId is required' });
      }

      const filters: any = {};
      if (from) filters.from = new Date(from as string);
      if (to) filters.to = new Date(to as string);

      const buffer = await exportService.exportContributors(
        repoId as string,
        format as 'csv' | 'xlsx',
        filters
      );

      const filename = `contributors-${Date.now()}.${format}`;
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader(
        'Content-Type',
        format === 'csv' ? 'text/csv' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.send(buffer);
    } catch (error: any) {
      logger.error({ error }, 'Export contributors failed');
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/export/refactorings', async (req, res) => {
    try {
      const { repoId, format = 'csv', from, to, types, category } = req.query;

      if (!repoId) {
        return res.status(400).json({ error: 'repoId is required' });
      }

      const filters: any = {};
      if (from) filters.from = new Date(from as string);
      if (to) filters.to = new Date(to as string);
      if (types) filters.types = (types as string).split(',');
      if (category) filters.category = category as string;

      const buffer = await exportService.exportRefactorings(
        repoId as string,
        format as 'csv' | 'xlsx',
        filters
      );

      const filename = `refactorings-${Date.now()}.${format}`;
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader(
        'Content-Type',
        format === 'csv' ? 'text/csv' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.send(buffer);
    } catch (error: any) {
      logger.error({ error }, 'Export refactorings failed');
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/export/language-snapshots', async (req, res) => {
    try {
      const { repoId, format = 'csv', interval = 'MONTHLY' } = req.query;

      if (!repoId) {
        return res.status(400).json({ error: 'repoId is required' });
      }

      const buffer = await exportService.exportLanguageSnapshots(
        repoId as string,
        format as 'csv' | 'xlsx',
        interval as string
      );

      const filename = `language-snapshots-${Date.now()}.${format}`;
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader(
        'Content-Type',
        format === 'csv' ? 'text/csv' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.send(buffer);
    } catch (error: any) {
      logger.error({ error }, 'Export language snapshots failed');
      res.status(500).json({ error: error.message });
    }
  });

  // GraphQL endpoint with context
  app.use(
    '/graphql',
    expressMiddleware(server, {
      context: async () => ({
        loaders: createLoaders(),
      }),
    })
  );

  app.listen(PORT, () => {
    logger.info(`🚀 Server ready at http://localhost:${PORT}/graphql`);
    logger.info(`📊 Health check at http://localhost:${PORT}/health`);
    logger.info(`📥 Export endpoints at http://localhost:${PORT}/export/*`);
  });
}

startServer().catch(error => {
  logger.error({ error }, 'Failed to start server');
  process.exit(1);
});
