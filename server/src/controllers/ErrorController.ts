import { AppError } from "../utils/http/AppError";
import { ErrorRequestHandler } from "express";

// Only `npm start` on a laptop shows where an error happened in the code
const SHOW_STACK = process.env.ENVIROMENT === "DEV";

/**
 * Error Handling middleware
 */
const errorHandler: ErrorRequestHandler = async (
  error: AppError | Error,
  _,
  response,
  __
) => {
  if (error instanceof AppError) {
    response.status(error.statusCode).send({
      status: error.status,
      statusCode: error.statusCode,
      message: error.message,
      ...(SHOW_STACK ? { stack: error.stack } : {}),
    });

    return;
  }

  // Kept in the server log, since the answer no longer shows it
  console.error(error);

  response.status(500).send({
    status: "fail",
    statusCode: 500,
    message: "Ada masalah di server. Coba lagi sebentar lagi.",
    ...(SHOW_STACK ? { stack: error.stack } : {}),
  });
};

export default errorHandler;
