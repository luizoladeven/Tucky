import { Request, Response, NextFunction } from 'express';

export interface HttpErrorRecord {
  timestamp: string;
  method: string;
  path: string;
  status: number;
  durationMs: number;
}

export interface OperationalMetrics {
  totalRequests: number;
  status2xx: number;
  status3xx: number;
  status4xx: number;
  status5xx: number;
  status429: number;
  adminEndpoints: {
    totalRequests: number;
    avgLatencyMs: number;
    maxLatencyMs: number;
    recentLatenciesMs: number[];
  };
  recentErrors: HttpErrorRecord[];
  startedAt: string;
}

class MetricsCollector {
  private totalRequests = 0;
  private status2xx = 0;
  private status3xx = 0;
  private status4xx = 0;
  private status5xx = 0;
  private status429 = 0;

  private adminRequestsCount = 0;
  private adminTotalDurationMs = 0;
  private adminMaxLatencyMs = 0;
  private adminRecentLatencies: number[] = [];

  private recentErrors: HttpErrorRecord[] = [];
  private readonly maxRecentErrors = 20;
  private startedAt = new Date().toISOString();

  middleware() {
    return (req: Request, res: Response, next: NextFunction) => {
      const start = Date.now();
      this.totalRequests++;

      res.on('finish', () => {
        const duration = Date.now() - start;
        const status = res.statusCode;

        if (status >= 200 && status < 300) {
          this.status2xx++;
        } else if (status >= 300 && status < 400) {
          this.status3xx++;
        } else if (status >= 400 && status < 500) {
          this.status4xx++;
          if (status === 429) {
            this.status429++;
          }
        } else if (status >= 500) {
          this.status5xx++;
        }

        // Track administrative endpoints latency
        if (req.path.startsWith('/api/admin')) {
          this.adminRequestsCount++;
          this.adminTotalDurationMs += duration;
          if (duration > this.adminMaxLatencyMs) {
            this.adminMaxLatencyMs = duration;
          }
          this.adminRecentLatencies.push(duration);
          if (this.adminRecentLatencies.length > 50) {
            this.adminRecentLatencies.shift();
          }
        }

        // Track recent error requests (4xx and 5xx)
        if (status >= 400) {
          this.recentErrors.unshift({
            timestamp: new Date().toISOString(),
            method: req.method,
            path: req.originalUrl || req.path,
            status,
            durationMs: duration,
          });
          if (this.recentErrors.length > this.maxRecentErrors) {
            this.recentErrors.pop();
          }
        }
      });

      next();
    };
  }

  getMetrics(): OperationalMetrics {
    const avgAdminLatency = this.adminRequestsCount > 0
      ? Math.round((this.adminTotalDurationMs / this.adminRequestsCount) * 10) / 10
      : 0;

    return {
      totalRequests: this.totalRequests,
      status2xx: this.status2xx,
      status3xx: this.status3xx,
      status4xx: this.status4xx,
      status5xx: this.status5xx,
      status429: this.status429,
      adminEndpoints: {
        totalRequests: this.adminRequestsCount,
        avgLatencyMs: avgAdminLatency,
        maxLatencyMs: this.adminMaxLatencyMs,
        recentLatenciesMs: [...this.adminRecentLatencies],
      },
      recentErrors: [...this.recentErrors],
      startedAt: this.startedAt,
    };
  }
}

export const metricsCollector = new MetricsCollector();
export const metricsMiddleware = metricsCollector.middleware();
