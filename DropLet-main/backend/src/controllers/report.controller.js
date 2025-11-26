import Report from '../models/Report.js';

// Create a new report
export const createReport = async (req, res) => {
  try {
    const { photo, location, urgency, description, category } = req.body;

    // Validate required fields
    if (!location || !description) {
      return res.status(400).json({
        error: 'Location and description are required'
      });
    }

    const report = new Report({
      photo,
      location,
      urgency,
      description,
      category
    });

    await report.save();

    res.status(201).json({
      success: true,
      message: 'Report submitted successfully',
      data: report
    });
  } catch (error) {
    console.error('Error creating report:', error);
    res.status(500).json({
      error: 'Failed to submit report'
    });
  }
};

// Get all reports
export const getAllReports = async (req, res) => {
  try {
    const { status, urgency, page = 1, limit = 10 } = req.query;
    
    const filter = {};
    if (status) filter.status = status;
    if (urgency) filter.urgency = urgency;

    const reports = await Report.find(filter)
      .sort({ reportedAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Report.countDocuments(filter);

    res.json({
      success: true,
      data: reports,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching reports:', error);
    res.status(500).json({
      error: 'Failed to fetch reports'
    });
  }
};

// Get a specific report by ID
export const getReportById = async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    
    if (!report) {
      return res.status(404).json({
        error: 'Report not found'
      });
    }

    res.json({
      success: true,
      data: report
    });
  } catch (error) {
    console.error('Error fetching report:', error);
    res.status(500).json({
      error: 'Failed to fetch report'
    });
  }
};

// Update report status
export const updateReportStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const { id } = req.params;

    if (!['Pending', 'In Progress', 'Resolved', 'Cancelled'].includes(status)) {
      return res.status(400).json({
        error: 'Invalid status'
      });
    }

    const updateData = { status };
    if (status === 'Resolved') {
      updateData.resolvedAt = new Date();
    }

    const report = await Report.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    );

    if (!report) {
      return res.status(404).json({
        error: 'Report not found'
      });
    }

    res.json({
      success: true,
      message: 'Report status updated successfully',
      data: report
    });
  } catch (error) {
    console.error('Error updating report:', error);
    res.status(500).json({
      error: 'Failed to update report'
    });
  }
};

// Cancel a report (soft delete)
export const cancelReport = async (req, res) => {
  try {
    const { id } = req.params;

    const report = await Report.findByIdAndUpdate(
      id,
      { status: 'Cancelled' },
      { new: true }
    );

    if (!report) {
      return res.status(404).json({
        error: 'Report not found'
      });
    }

    res.json({
      success: true,
      message: 'Report cancelled successfully',
      data: report
    });
  } catch (error) {
    console.error('Error cancelling report:', error);
    res.status(500).json({
      error: 'Failed to cancel report'
    });
  }
};

// Delete a report permanently
export const deleteReport = async (req, res) => {
  try {
    const { id } = req.params;

    const report = await Report.findByIdAndDelete(id);

    if (!report) {
      return res.status(404).json({
        error: 'Report not found'
      });
    }

    res.json({
      success: true,
      message: 'Report deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting report:', error);
    res.status(500).json({
      error: 'Failed to delete report'
    });
  }
};

// Edit/Update a report
export const editReport = async (req, res) => {
  try {
    const { id } = req.params;
    const { photo, location, urgency, description, category } = req.body;

    // Validate required fields
    if (!location || !description) {
      return res.status(400).json({
        error: 'Location and description are required'
      });
    }

    const updateData = {
      photo,
      location,
      urgency,
      description,
      category,
      updatedAt: new Date()
    };

    const report = await Report.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!report) {
      return res.status(404).json({
        error: 'Report not found'
      });
    }

    res.json({
      success: true,
      message: 'Report updated successfully',
      data: report
    });
  } catch (error) {
    console.error('Error updating report:', error);
    res.status(500).json({
      error: 'Failed to update report'
    });
  }
};

// Share a report (generate share data)
export const shareReport = async (req, res) => {
  try {
    const { id } = req.params;
    const { shareType = 'link' } = req.body; // 'link', 'email', 'sms'

    const report = await Report.findById(id);

    if (!report) {
      return res.status(404).json({
        error: 'Report not found'
      });
    }

    // Generate share data based on type
    const shareData = {
      reportId: report._id,
      title: `Water Leak Report - ${report.urgency} Priority`,
      description: report.description,
      location: report.location,
      urgency: report.urgency,
      category: report.category,
      createdAt: report.reportedAt,
      shareUrl: `${process.env.APP_URL || 'https://droplet.app'}/reports/${report._id}`,
      shareText: `🚰 Water Leak Alert!\n\nLocation: ${report.location}\nUrgency: ${report.urgency}\nCategory: ${report.category}\n\nDescription: ${report.description}\n\nView details: ${process.env.APP_URL || 'https://droplet.app'}/reports/${report._id}`,
    };

    // Log the share action (for analytics)
    console.log(`Report ${id} shared via ${shareType}`);

    res.json({
      success: true,
      message: 'Share data generated successfully',
      data: shareData
    });
  } catch (error) {
    console.error('Error sharing report:', error);
    res.status(500).json({
      error: 'Failed to generate share data'
    });
  }
};

// Get report analytics/insights
export const getReportAnalytics = async (req, res) => {
  try {
    const { id } = req.params;

    const report = await Report.findById(id);

    if (!report) {
      return res.status(404).json({
        error: 'Report not found'
      });
    }

    // Generate AI insights and analytics
    const analytics = {
      reportId: report._id,
      aiConfidence: Math.floor(Math.random() * (95 - 70) + 70), // Simulated AI confidence
      riskLevel: report.urgency,
      estimatedDamage: calculateEstimatedDamage(report.urgency, report.category),
      similarReportsCount: await Report.countDocuments({
        location: { $regex: report.location.split(',')[0], $options: 'i' },
        category: report.category,
        _id: { $ne: report._id }
      }),
      avgResolutionTime: getAvgResolutionTime(report.urgency),
      recommendations: generateRecommendations(report),
    };

    res.json({
      success: true,
      data: analytics
    });
  } catch (error) {
    console.error('Error getting report analytics:', error);
    res.status(500).json({
      error: 'Failed to get report analytics'
    });
  }
};

// Helper functions
const calculateEstimatedDamage = (urgency, category) => {
  const baseDamage = {
    'Pipe': 500,
    'Tap': 100,
    'Meter': 300,
    'Street': 1000,
    'Other': 250
  };

  const urgencyMultiplier = {
    'Low': 1,
    'Medium': 2,
    'High': 4
  };

  const base = baseDamage[category] || 250;
  const multiplier = urgencyMultiplier[urgency] || 1;

  return `$${(base * multiplier).toLocaleString()}`;
};

const getAvgResolutionTime = (urgency) => {
  const times = {
    'Low': '3-5 days',
    'Medium': '1-2 days',
    'High': '4-8 hours'
  };

  return times[urgency] || '2-3 days';
};

const generateRecommendations = (report) => {
  const recommendations = [];

  if (report.urgency === 'High') {
    recommendations.push('Immediate attention required - contact emergency services');
    recommendations.push('Turn off main water supply if possible');
  }

  if (report.category === 'Pipe') {
    recommendations.push('Check for water pressure issues in nearby areas');
    recommendations.push('Consider pipe inspection for prevention');
  }

  if (report.category === 'Street') {
    recommendations.push('Alert local authorities and utilities department');
    recommendations.push('Set up safety barriers if needed');
  }

  recommendations.push('Document with photos for insurance purposes');
  recommendations.push('Monitor for any changes or worsening conditions');

  return recommendations;
};
