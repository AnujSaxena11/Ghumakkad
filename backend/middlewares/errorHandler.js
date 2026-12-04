const errorHandler = (err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    if (statusCode >= 500) {
        console.error("[Server Error]", err);
    }
    const message =
        statusCode >= 500 && process.env.NODE_ENV === "production"
            ? "Internal Server Error"
            : err.message || "Internal Server Error";
    res.status(statusCode).json({ error: message });
};

export default errorHandler;
export { errorHandler };
