const mongoose = require('mongoose');

const notificationLogSchema = new mongoose.Schema({
  notificationId: {
    type: String,
    required: true,
    unique: true
  },
  requestId: {
    type: String,
    required: true
  },
  usn: {
    type: String,
    default: ''
  },
  studentName: {
    type: String,
    default: ''
  },
  eventType: {
    type: String,
    enum: [
      'REQUEST_INITIATED',
      'DESK_APPROVED',
      'CORRECTION_REQUESTED',
      'REQUEST_REJECTED',
      'CERTIFICATE_ISSUED',
      'SLA_WARNING',
      'SLA_BREACH_ESCALATION'
    ],
    required: true
  },
  channel: {
    type: String,
    enum: ['EMAIL_SIMULATED', 'WEBHOOK_DISPATCH', 'IN_APP_ALERT'],
    default: 'EMAIL_SIMULATED'
  },
  recipientEmail: {
    type: String,
    required: true
  },
  recipientRole: {
    type: String,
    default: 'student'
  },
  deskId: {
    type: String,
    default: null
  },
  subject: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  webhookPayload: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  deliveryStatus: {
    type: String,
    enum: ['DELIVERED', 'SIMULATED', 'FAILED'],
    default: 'SIMULATED'
  },
  read: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

module.exports = mongoose.model('NotificationLog', notificationLogSchema);
