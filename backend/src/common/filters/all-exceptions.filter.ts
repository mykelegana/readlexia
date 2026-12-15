import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ThrottlerException } from '@nestjs/throttler';
import { mysqlErrorCode } from '../db-errors';

interface ErrorBody {
  statusCode: number;
  message: string | string[];
  requestId: string;
  timestamp: string;
  path: string;
}

/**
 * One error shape for every response. Unexpected errors return a generic 500
 * message; their details go to the log only, and database errors are reduced to
 * the MySQL error code because their messages can contain user data.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const requestId = request.id ?? 'unknown';

    let status: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Something went wrong. Please try again later.';

    if (exception instanceof ThrottlerException) {
      status = HttpStatus.TOO_MANY_REQUESTS;
      message = 'Too many tries. Please wait a little and try again.';
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      message = extractMessage(exception.getResponse(), exception.message);
    } else {
      const dbCode = mysqlErrorCode(exception);
      if (dbCode !== null) {
        this.logger.error(
          `[${requestId}] Database error ${dbCode} on ${request.method} ${request.path}`,
        );
      } else if (exception instanceof Error) {
        this.logger.error(
          `[${requestId}] Unhandled ${exception.name} on ${request.method} ${request.path}`,
          exception.stack,
        );
      } else {
        this.logger.error(`[${requestId}] Unknown exception type: ${typeof exception}`);
      }
    }

    const body: ErrorBody = {
      statusCode: status,
      message,
      requestId,
      timestamp: new Date().toISOString(),
      path: request.path,
    };
    response.status(status).json(body);
  }
}

function extractMessage(payload: string | object, fallback: string): string | string[] {
  if (typeof payload === 'string') return payload;
  const candidate = (payload as { message?: unknown }).message;
  if (typeof candidate === 'string') return candidate;
  if (Array.isArray(candidate) && candidate.every((item) => typeof item === 'string')) {
    return candidate;
  }
  return fallback;
}
