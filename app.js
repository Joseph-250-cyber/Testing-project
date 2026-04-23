import express from 'express';
import cors from 'cors';
import todoRoutes from './routes/todoRoutes.js';
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import dns from 'dns';
import errorHandler from './middleware/errorHandler.js';

dns.setServers(['8.8.8.8', '8.8.4.4']);

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.use('/api/auth', authRoutes);
app.use('/api/todos', todoRoutes);
app.use('/api/admin', adminRoutes);

app.get('/', (req, res) => {
    res.json({
        message: 'SQA Course environment is ready!',
        moduleTypes: 'ES modules',
        nodeVersion: process.version
    });
});

app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString()
    });
});
app.use(errorHandler);

// app.use((err, req, res) => {
//    console.error(err.stack);
//      res.status(500).json({
//          success: false,
//          error: 'Server Error'
//      });
//  });

export default app;