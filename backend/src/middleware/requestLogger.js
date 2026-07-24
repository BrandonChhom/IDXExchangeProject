

const requestLogger = (req, res, next) => {
    const startTime = Date.now();
    
    res.on('finish', () => {
        const duration = Date.now() - startTime;
        console.log(`Request: ${req.method} ${req.url} ${res.statusCode} - Duration: ${duration} ms`);
    });


        

    next();
}

export default requestLogger;