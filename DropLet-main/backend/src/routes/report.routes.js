import { Router } from 'express';
import {
  createReport,
  getAllReports,
  getReportById,
  updateReportStatus,
  cancelReport,
  deleteReport,
  editReport,
  shareReport,
  getReportAnalytics
} from '../controllers/report.controller.js';

const router = Router();

// Health check endpoint for reports
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Reports API is working',
    timestamp: new Date().toISOString(),
    endpoints: {
      'POST /': 'Create report',
      'GET /': 'Get all reports',
      'GET /:id': 'Get report by ID',
      'PUT /:id': 'Edit report',
      'DELETE /:id': 'Delete report',
      'POST /:id/share': 'Share report',
      'GET /:id/analytics': 'Get report analytics'
    }
  });
});

// POST /api/reports - Create a new report
router.post('/', createReport);

// GET /api/reports - Get all reports with optional filtering
router.get('/', getAllReports);

// GET /api/reports/:id - Get a specific report
router.get('/:id', getReportById);

// GET /api/reports/:id/analytics - Get report analytics and AI insights
router.get('/:id/analytics', getReportAnalytics);

// PUT /api/reports/:id - Edit/Update a report
router.put('/:id', editReport);

// PUT /api/reports/:id/status - Update report status
router.put('/:id/status', updateReportStatus);

// PUT /api/reports/:id/cancel - Cancel a report
router.put('/:id/cancel', cancelReport);

// POST /api/reports/:id/share - Generate share data for a report
router.post('/:id/share', shareReport);

// DELETE /api/reports/:id - Delete a report permanently
router.delete('/:id', deleteReport);

export default router;
