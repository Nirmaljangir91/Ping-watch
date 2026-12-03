
require('dotenv').config();

const express = require('express');
const cors = require('cors');

const Dbconfigration = require('./Src/Config/db.cofing');
const notfoundMiddleware = require('./Src/Middleware/notFound.middleware');
const errorHandlerMiddleware = require('./Src/Middleware/errorHandler.middleware');
const userRoutes = require('./Src/Routes/User.routes');

const app = express();

// Middlewares
app.use(cors({
    origin: ['http://localhost:3000'],
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json());

// Routes
app.get('/', (req, res) => {
    res.send('Hello World!');
});

app.use('/api/auth', userRoutes);

// Error handling
// app.use(notfoundMiddleware);
// app.use(errorHandlerMiddleware);

// Start server after database connection
const startServer = async () => {
    try {
        await Dbconfigration();

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });

    } catch (error) {
        console.error('Server startup failed:', error.message);
        process.exit(1);
    }
};

startServer();
