import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { PrismaClient } from '@prisma/client';
import { parseLogFile } from '../services/logParser';
import { analyzeIncident, chatWithIncident } from '../services/aiService';
import { createHttpError } from '../middleware/errorHandler';

const router = Router();
const prisma = new PrismaClient();

const ALLOWED_EXTENSIONS = ['.txt', '.log', '.json', '.csv'];
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const VALID_STATUSES = ['OPEN', 'INVESTIGATING', 'RESOLVED'] as const;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (_req, file, cb) => {
    const ext = '.' + (file.originalname.split('.').pop()?.toLowerCase() || '');
    if (ALLOWED_EXTENSIONS.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type. Accepted formats: ${ALLOWED_EXTENSIONS.join(', ')}`));
    }
  },
});

// POST /upload
router.post(
  '/upload',
  (req: Request, res: Response, next: NextFunction) => {
    upload.single('file')(req, res, (err) => {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return next(createHttpError(413, 'File size exceeds 10MB limit'));
      }
      if (err) return next(createHttpError(400, err.message));
      next();
    });
  },
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) throw createHttpError(400, 'No file provided');
      const content = req.file.buffer.toString('utf-8');
      if (content.trim().length === 0)
        throw createHttpError(400, 'File is empty and contains no analyzable content');

      const filename = req.file.originalname;
      const events = parseLogFile(content, filename);
      const analysis = await analyzeIncident(events, filename);

      const incident = await prisma.incident.create({
        data: {
          title: analysis.title,
          filename,
          severity: analysis.severity,
          summary: analysis.summary,
          rootCause: analysis.rootCause,
          recommendation: analysis.recommendation,
          mttrMinutes: analysis.mttrMinutes,
          errorRate: analysis.errorRate,
          affectedEndpoints: analysis.affectedEndpoints,
          eventTypeCounts: analysis.eventTypeCounts,
          timelineEvents: {
            create: events.map((e) => ({
              timestamp: e.timestamp,
              description: e.description,
              eventType: e.eventType,
              serviceName: e.serviceName,
              severity: e.severity,
            })),
          },
          impactedServices: {
            create: analysis.impactedServices.map((s) => ({
              name: s.name,
              impact: s.impact,
            })),
          },
        },
        include: {
          timelineEvents: { orderBy: { timestamp: 'asc' } },
          impactedServices: true,
        },
      });

      res.status(201).json(incident);
    } catch (err) {
      next(err);
    }
  }
);

// GET /
router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const incidents = await prisma.incident.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        filename: true,
        severity: true,
        status: true,
        summary: true,
        createdAt: true,
        mttrMinutes: true,
        errorRate: true,
      },
    });
    res.json(incidents);
  } catch (err) {
    next(err);
  }
});

// GET /stats
router.get('/stats', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const incidents = await prisma.incident.findMany({
      select: {
        severity: true,
        status: true,
        mttrMinutes: true,
        errorRate: true,
        createdAt: true,
        eventTypeCounts: true,
      },
    });

    const severityCounts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
    const statusCounts = { OPEN: 0, INVESTIGATING: 0, RESOLVED: 0 };
    let totalMttr = 0;
    let totalErrorRate = 0;
    const eventTypeTotals: Record<string, number> = {};

    for (const inc of incidents) {
      severityCounts[inc.severity]++;
      statusCounts[inc.status]++;
      totalMttr += inc.mttrMinutes;
      totalErrorRate += inc.errorRate;
      const etc = inc.eventTypeCounts as Record<string, number>;
      for (const [type, count] of Object.entries(etc)) {
        eventTypeTotals[type] = (eventTypeTotals[type] || 0) + count;
      }
    }

    res.json({
      total: incidents.length,
      severityCounts,
      statusCounts,
      avgMttrMinutes: incidents.length > 0 ? Math.round(totalMttr / incidents.length) : 0,
      avgErrorRate: incidents.length > 0 ? Math.round(totalErrorRate / incidents.length) : 0,
      eventTypeTotals,
    });
  } catch (err) {
    next(err);
  }
});

// GET /:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const incident = await prisma.incident.findUnique({
      where: { id: req.params.id as string },
      include: {
        timelineEvents: { orderBy: { timestamp: 'asc' } },
        impactedServices: true,
      },
    });
    if (!incident) throw createHttpError(404, 'Incident not found');
    res.json(incident);
  } catch (err) {
    next(err);
  }
});

// PATCH /:id/status
router.patch('/:id/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status } = req.body as { status?: string };
    if (!status || !VALID_STATUSES.includes(status as typeof VALID_STATUSES[number])) {
      throw createHttpError(400, `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`);
    }

    const incident = await prisma.incident.update({
      where: { id: req.params.id as string },
      data: { status: status as typeof VALID_STATUSES[number] },
      select: { id: true, status: true, updatedAt: true },
    });

    res.json(incident);
  } catch (err) {
    next(err);
  }
});

// GET /:id/chat
router.get('/:id/chat', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const messages = await prisma.chatMessage.findMany({
      where: { incidentId: req.params.id as string },
      orderBy: { createdAt: 'asc' },
    });
    res.json(messages);
  } catch (err) {
    next(err);
  }
});

// POST /:id/chat
router.post('/:id/chat', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { message } = req.body as { message?: string };
    if (!message || !message.trim()) throw createHttpError(400, 'Message is required');
    if (message.length > 2000) throw createHttpError(400, 'Message too long (max 2000 chars)');

    const incident = await prisma.incident.findUnique({
      where: { id: req.params.id as string },
      include: {
        timelineEvents: { orderBy: { timestamp: 'asc' } },
        impactedServices: true,
        chatMessages: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!incident) throw createHttpError(404, 'Incident not found');

    // Save user message
    const userMsg = await prisma.chatMessage.create({
      data: {
        incidentId: incident.id,
        role: 'user',
        content: message.trim(),
      },
    });

    // Build history from stored messages (excluding the one just saved)
    const history = incident.chatMessages.map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }));

    // Call AI
    const aiText = await chatWithIncident(
      {
        title: incident.title,
        severity: incident.severity,
        summary: incident.summary,
        rootCause: incident.rootCause,
        recommendation: incident.recommendation,
        impactedServices: incident.impactedServices,
        affectedEndpoints: incident.affectedEndpoints,
        mttrMinutes: incident.mttrMinutes,
        errorRate: incident.errorRate,
        eventTypeCounts: incident.eventTypeCounts as Record<string, number>,
        timelineEvents: incident.timelineEvents,
      },
      history,
      message.trim()
    );

    // Save AI response
    const assistantMsg = await prisma.chatMessage.create({
      data: {
        incidentId: incident.id,
        role: 'assistant',
        content: aiText,
      },
    });

    res.status(201).json({ userMessage: userMsg, assistantMessage: assistantMsg });
  } catch (err) {
    next(err);
  }
});

// DELETE /:id
router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await prisma.incident.findUnique({
      where: { id: req.params.id as string },
      select: { id: true },
    });
    if (!existing) throw createHttpError(404, 'Incident not found');

    await prisma.incident.delete({ where: { id: req.params.id as string } });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
