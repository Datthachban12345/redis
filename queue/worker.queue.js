import { Worker } from 'bullmq';
import { redisConnection } from '../config/redis.js';
import { saveEmailToDB } from '../models/email.models.js';

const worker = new Worker(
  'emailQueue',
  async job => {
    if (job.name === 'saveEmail') {
      await saveEmailToDB(job.data);
    }

  },
  { connection: redisConnection }
);


worker.on('failed', (job, err) => {
  console.error(`Job ${job.id} failed`, err);
});